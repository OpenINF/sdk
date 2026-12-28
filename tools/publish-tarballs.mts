/**
 * @file Publish tarballs that another job has already built.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/publish-tarballs
 */

// Import nothing but Node.js's own modules here. This runs in the one job that
// npm trusts to publish, and an installed dependency would be code from
// somewhere else running beside that trust.
import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REGISTRY = 'https://registry.npmjs.org/';

// npm scans a version before it serves it. That takes about five minutes, and
// at busy times 15 or more.
const POLL = 15_000;
const PATIENCE = 60 * 60_000;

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
  /** Whether the version can be installed. */
  has: (name: string, version: string) => Promise<boolean>;
  publish: (tarball: Tarball) => void;
  /** Settles once the version can be installed. */
  served: (name: string, version: string) => Promise<void>;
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

/**
 * Each package waits until npm serves the ones it depends on. npm releases
 * versions in whatever order their scans finish, so without the wait a package
 * could be on the registry before something it needs, or without it for good.
 */
export async function publishTarballs(
  tarballs: readonly Tarball[],
  registry: Registry
): Promise<{ published: string[]; skipped: string[] }> {
  const published: string[] = [];
  const skipped: string[] = [];
  const pending = new Map<string, string>();
  const settle = async (name: string) => {
    const version = pending.get(name);
    if (version === undefined) return;
    await registry.served(name, version);
    pending.delete(name);
  };
  for (const tarball of publishOrder(tarballs)) {
    const { dependencies = {}, name, version } = tarball.manifest;
    if (await registry.has(name, version)) {
      skipped.push(`${name}@${version}`);
      continue;
    }
    for (const dependency of Object.keys(dependencies)) {
      await settle(dependency);
    }
    registry.publish(tarball);
    pending.set(name, version);
    published.push(`${name}@${version}`);
  }
  for (const name of [...pending.keys()]) await settle(name);
  return { published, skipped };
}

/**
 * Whether npm refused a version because it already has it. A version that is
 * still being scanned looks unpublished until npm says this.
 */
export function alreadySent(output: string): boolean {
  return /cannot publish over (?:the )?previously (?:published|staged) version/i.test(
    output
  );
}

/** Asks for what an installer reads: the version's metadata, then its files. */
export async function isPublished(
  name: string,
  version: string,
  request: typeof fetch = fetch
): Promise<boolean> {
  const response = await request(`${REGISTRY}${encodeURIComponent(name)}`, {
    headers: { accept: 'application/vnd.npm.install-v1+json' },
  });
  if (response.status === 404) return false;
  if (!response.ok) {
    throw new Error(`Reading ${name} failed: ${response.status}`);
  }
  const { versions } = (await response.json()) as {
    versions?: Record<string, { dist: { tarball: string } }>;
  };
  const found = versions?.[version];
  if (found === undefined) return false;

  const file = await request(found.dist.tarball, { method: 'HEAD' });
  if (file.ok) return true;
  if (file.status === 404) return false;
  throw new Error(`Reading ${name}@${version} failed: ${file.status}`);
}

export async function waitUntilServed(
  id: string,
  check: () => Promise<boolean>,
  { patience = PATIENCE, poll = POLL } = {}
): Promise<void> {
  const deadline = Date.now() + patience;
  let problem = '';
  for (;;) {
    try {
      if (await check()) return;
      problem = '';
    } catch (error) {
      problem = ` (${String(error)})`;
    }
    if (Date.now() >= deadline) {
      throw new Error(
        `npm accepted ${id} but does not serve it yet${problem}. ` +
          'Re-run the failed jobs to go on from here.'
      );
    }
    await delay(poll);
  }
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
      const { error, status, stderr } = spawnSync(
        'npm',
        publishArguments(tarball),
        {
          // Not from the repository, whose `devEngines` refuses npm.
          cwd: directory,
          encoding: 'utf8',
          stdio: ['inherit', 'inherit', 'pipe'],
        }
      );
      if (error) throw error;
      process.stderr.write(stderr);
      if (status === 0) return;
      const { name } = tarball.manifest;
      if (!alreadySent(stderr)) throw new Error(`Publishing ${name} failed`);
      process.stdout.write(`npm already has ${name}, going on\n`);
    },
    served: async (name, version) => {
      const id = `${name}@${version}`;
      process.stdout.write(`waiting for npm to serve ${id}\n`);
      await waitUntilServed(id, async () => isPublished(name, version));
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
