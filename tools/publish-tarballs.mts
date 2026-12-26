/**
 * @file Publish tarballs that another job has already built.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/publish-tarballs
 */

// Import nothing but Node.js's own modules here. This runs in the one job that
// npm trusts to publish, and an installed dependency would be code from
// somewhere else running beside that trust.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REGISTRY = 'https://registry.npmjs.org/';

export interface Manifest {
  dependencies?: Record<string, string>;
  name: string;
  private?: boolean;
  version: string;
}

export interface Tarball {
  file: string;
  manifest: Manifest;
}

export interface Registry {
  has: (name: string, version: string) => Promise<boolean>;
  publish: (tarball: Tarball) => void;
}

/**
 * The build runs third-party code, so what it hands over is held to the
 * workspace before any of it is published.
 */
export function checkTarballs(
  tarballs: readonly Tarball[],
  workspace: readonly Manifest[]
): void {
  const id = ({ name, version }: Manifest) => `${name}@${version}`;
  const expected = workspace
    .filter((manifest) => manifest.private !== true)
    .map(id)
    .sort();
  const actual = tarballs.map(({ manifest }) => id(manifest)).sort();
  if (expected.join('\n') !== actual.join('\n')) {
    throw new Error(
      `The tarballs are not this workspace's packages.\n` +
        `Expected: ${expected.join(', ')}\nFound: ${actual.join(', ')}`
    );
  }
}

/**
 * Dependencies go first, so that a release that stops halfway leaves nothing on
 * the registry that asks for a version that isn't there.
 */
export function publishOrder(tarballs: readonly Tarball[]): Tarball[] {
  const waiting = new Map(tarballs.map((t) => [t.manifest.name, t]));
  const ordered: Tarball[] = [];
  while (waiting.size > 0) {
    const ready = [...waiting.values()].filter(
      ({ manifest }) =>
        !Object.keys(manifest.dependencies ?? {}).some((name) =>
          waiting.has(name)
        )
    );
    if (ready.length === 0) {
      throw new Error(`Circular dependency: ${[...waiting.keys()].join(', ')}`);
    }
    for (const tarball of ready) {
      waiting.delete(tarball.manifest.name);
      ordered.push(tarball);
    }
  }
  return ordered;
}

export function publishArguments({ file, manifest }: Tarball): string[] {
  // Given here because npm prefers these to a tarball's own `publishConfig`.
  const args = [
    'publish',
    file,
    '--access=public',
    '--provenance',
    `--registry=${REGISTRY}`,
  ];
  // npm refuses a prerelease without a tag.
  const [, prerelease] = manifest.version.split('+')[0]!.split(/-(.*)/s);
  if (prerelease !== undefined) {
    const [channel] = prerelease.split('.');
    args.push(`--tag=${/^\d+$/.test(channel!) ? 'next' : channel}`);
  }
  return args;
}

export async function publishTarballs(
  tarballs: readonly Tarball[],
  registry: Registry
): Promise<{ published: string[]; skipped: string[] }> {
  const published: string[] = [];
  const skipped: string[] = [];
  for (const tarball of publishOrder(tarballs)) {
    const { name, version } = tarball.manifest;
    if (await registry.has(name, version)) {
      skipped.push(`${name}@${version}`);
      continue;
    }
    registry.publish(tarball);
    published.push(`${name}@${version}`);
  }
  return { published, skipped };
}

export async function isPublished(
  name: string,
  version: string,
  request: typeof fetch = fetch
): Promise<boolean> {
  const url = `${REGISTRY}${encodeURIComponent(name)}/${version}`;
  const response = await request(url);
  if (response.ok) return true;
  if (response.status === 404) return false;
  throw new Error(`Reading ${name}@${version} failed: ${response.status}`);
}

function readTarballs(directory: string): Tarball[] {
  return readdirSync(directory)
    .filter((entry) => entry.endsWith('.tgz'))
    .map((entry) => {
      const file = path.join(directory, entry);
      const text = execFileSync(
        'tar',
        ['-xzOf', file, 'package/package.json'],
        { encoding: 'utf8' }
      );
      return { file, manifest: JSON.parse(text) as Manifest };
    });
}

function readWorkspace(): Manifest[] {
  return readdirSync(path.join(ROOT, 'packages'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(
      (entry) =>
        JSON.parse(
          readFileSync(
            path.join(ROOT, 'packages', entry.name, 'package.json'),
            'utf8'
          )
        ) as Manifest
    );
}

async function main(): Promise<void> {
  if (process.argv[2] === undefined) {
    throw new Error('Usage: node tools/publish-tarballs.mts <directory>');
  }
  const directory = path.resolve(process.argv[2]);
  const tarballs = readTarballs(directory);
  checkTarballs(tarballs, readWorkspace());

  const { published, skipped } = await publishTarballs(tarballs, {
    has: async (name, version) => isPublished(name, version),
    publish: (tarball) => {
      // Not from the repository, whose `devEngines` refuses npm.
      execFileSync('npm', publishArguments(tarball), {
        cwd: directory,
        stdio: 'inherit',
      });
    },
  });
  for (const id of skipped) process.stdout.write(`already on npm: ${id}\n`);
  for (const id of published) process.stdout.write(`published: ${id}\n`);
}

if (
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
