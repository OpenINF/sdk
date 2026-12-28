/**
 * @file Give every published version its tag and its GitHub release.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/reconcile-github-releases
 */
import { execFileSync } from 'node:child_process';
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// OpenSSF Scorecard looks for provenance by this extension.
const PROVENANCE_NAME = 'provenance.intoto.jsonl';

export interface ReleaseSpec {
  body: string;
  commit: string;
  tag: string;
  version: string;
}

export interface ExistingRelease {
  isDraft: boolean;
  tagName: string;
}

interface Verified {
  attestation: { bundle: unknown };
}

export type Run = (
  program: 'gh' | 'npm',
  args: readonly string[],
  options?: { cwd?: string; input?: string }
) => string;

/** Extract one version's body from a Changesets changelog. */
export function changelogEntry(changelog: string, version: string): string {
  const heading = `## ${version}`;
  const allLines = changelog.split('\n');
  const start = allLines.findIndex((line) => line.trimEnd() === heading);
  if (start === -1) throw new Error(`Missing changelog entry for ${version}`);

  const lines = allLines.slice(start + 1);
  const end = lines.findIndex((line) => line.startsWith('## '));
  return lines
    .slice(0, end === -1 ? undefined : end)
    .join('\n')
    .trim();
}

export async function reconcileRelease(
  release: ReleaseSpec,
  existing: readonly ExistingRelease[],
  provenance: () => Promise<string>,
  run: Run
): Promise<'created' | 'exists'> {
  const found = existing.find(({ tagName }) => tagName === release.tag);
  if (found?.isDraft === false) return 'exists';

  const file = await provenance();
  // `gh` publishes only once the file is attached, so a draft is a release that
  // was interrupted before that.
  if (found) run('gh', ['release', 'delete', release.tag, '--yes']);
  run(
    'gh',
    [
      'release',
      'create',
      release.tag,
      file,
      `--target=${release.commit}`,
      `--title=${release.tag}`,
      '--notes-file=-',
      ...(release.version.includes('-') ? ['--prerelease'] : []),
    ],
    { input: release.body }
  );
  return 'created';
}

/**
 * Looked up by the bytes npm serves rather than taken from the current build,
 * because a version that an earlier run published can differ from a rebuild.
 */
export async function writeProvenance(
  id: string,
  repository: string,
  directory: string,
  run: Run
): Promise<string> {
  // Not from the repository, whose `devEngines` refuses npm.
  const tarball = run(
    'npm',
    ['pack', id, '--registry=https://registry.npmjs.org/'],
    { cwd: directory }
  ).trim();

  const [verified] = JSON.parse(
    run('gh', [
      'attestation',
      'verify',
      path.join(directory, tarball),
      `--repo=${repository}`,
      `--signer-workflow=${repository}/.github/workflows/build-packages.yml`,
      '--source-ref=refs/heads/main',
      '--deny-self-hosted-runners',
      '--format=json',
    ])
  ) as Verified[];
  if (!verified) throw new Error(`No provenance for the ${id} npm serves`);

  const file = path.join(directory, PROVENANCE_NAME);
  // One line, because `gh` reads a `.jsonl` bundle line by line.
  await writeFile(file, `${JSON.stringify(verified.attestation.bundle)}\n`);
  return file;
}

/**
 * The publish job has seen npm serve every version, but npm's caches can give
 * this one an answer that is up to five minutes old.
 */
export async function retry<T>(
  attempt: () => Promise<T>,
  waits: readonly number[] = [5_000, 15_000, 30_000, 60_000, 120_000, 120_000]
): Promise<T> {
  for (const wait of waits) {
    try {
      return await attempt();
    } catch {
      await delay(wait);
    }
  }
  return attempt();
}

async function main(): Promise<void> {
  const {
    GH_TOKEN: token,
    GITHUB_REPOSITORY: repository,
    GITHUB_SHA: commit,
    ...env
  } = process.env;
  if (!repository || !token || !commit) {
    throw new Error('GH_TOKEN, GITHUB_REPOSITORY, and GITHUB_SHA are required');
  }

  const run: Run = (program, args, options) =>
    execFileSync(program, args, {
      ...options,
      encoding: 'utf8',
      // The token is GitHub's, and must not reach npm.
      env:
        program === 'gh'
          ? { ...env, GH_REPO: repository, GH_TOKEN: token }
          : env,
      stdio: ['pipe', 'pipe', 'inherit'],
    });

  const existing = run('gh', [
    'api',
    '--paginate',
    `repos/${repository}/releases?per_page=100`,
    '--jq=.[] | {isDraft: .draft, tagName: .tag_name}',
  ])
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as ExistingRelease);

  const temporary = await mkdtemp(path.join(tmpdir(), 'releases-'));
  try {
    const entries = await readdir(path.join(ROOT, 'packages'), {
      withFileTypes: true,
    });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const directory = path.join(ROOT, 'packages', entry.name);
      const manifest = JSON.parse(
        await readFile(path.join(directory, 'package.json'), 'utf8')
      ) as { name?: string; private?: boolean; version?: string };
      if (!manifest.name || !manifest.version || manifest.private) continue;
      const changelog = await readFile(
        path.join(directory, 'CHANGELOG.md'),
        'utf8'
      );
      const { name, version } = manifest;
      const tag = `${name}@${version}`;
      const files = path.join(temporary, entry.name);
      await mkdir(files);
      const result = await reconcileRelease(
        { body: changelogEntry(changelog, version), commit, tag, version },
        existing,
        async () =>
          retry(async () => writeProvenance(tag, repository, files, run)),
        run
      );
      process.stdout.write(`${result}: ${tag}\n`);
    }
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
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
