/**
 * @file Tests for recovery after a partially completed GitHub release.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/reconcile-github-releases.test
 */
import { deepStrictEqual, ok, rejects, strictEqual } from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';

import {
  changelogEntry,
  reconcileRelease,
  retry,
  writeProvenance,
  type Run,
} from './reconcile-github-releases.mts';

const release = {
  body: 'Fixed the release.',
  commit: '0123456789abcdef0123456789abcdef01234567',
  tag: '@openinf/util-core@3.0.0',
  version: '3.0.0',
};
const { tag: tagName } = release;
const provenance = async () => '/files/provenance.intoto.jsonl';

function recorder() {
  const calls: { args: readonly string[]; input: string | undefined }[] = [];
  const run: Run = (program, args, options) => {
    strictEqual(program, 'gh');
    calls.push({ args, input: options?.input });
    return '';
  };
  return { calls, run };
}

describe(reconcileRelease.name, () => {
  test('creates a missing release with its provenance', async () => {
    const { calls, run } = recorder();
    const others = [{ isDraft: false, tagName: '@openinf/util-core@2.0.0' }];
    strictEqual(
      await reconcileRelease(release, others, provenance, run),
      'created'
    );
    deepStrictEqual(calls, [
      {
        args: [
          'release',
          'create',
          release.tag,
          '/files/provenance.intoto.jsonl',
          `--target=${release.commit}`,
          `--title=${release.tag}`,
          '--notes-file=-',
        ],
        input: release.body,
      },
    ]);
  });

  test('marks a prerelease', async () => {
    const { calls, run } = recorder();
    const beta = { ...release, version: '3.0.0-beta.1' };
    await reconcileRelease(beta, [], provenance, run);
    ok(calls[0]?.args.includes('--prerelease'));
  });

  test('leaves a published release unchanged', async () => {
    const { calls, run } = recorder();
    const existing = [{ isDraft: false, tagName }];
    strictEqual(
      await reconcileRelease(release, existing, provenance, run),
      'exists'
    );
    deepStrictEqual(calls, []);
  });

  test('replaces a draft that an interrupted run left', async () => {
    const { calls, run } = recorder();
    const existing = [{ isDraft: true, tagName }];
    await reconcileRelease(release, existing, provenance, run);
    deepStrictEqual(
      calls.map(({ args }) => args.slice(0, 3)),
      [
        ['release', 'delete', tagName],
        ['release', 'create', tagName],
      ]
    );
  });

  test('creates nothing without provenance', async () => {
    const { calls, run } = recorder();
    const missing = async () => {
      throw new Error('no attestations found');
    };
    await rejects(
      reconcileRelease(release, [], missing, run),
      /no attestations found/
    );
    deepStrictEqual(calls, []);
  });
});

test('extracts exactly one version from a Changesets changelog', () => {
  const changelog = `# @openinf/util-core

## 3.1.0

Newer entry.

## 3.0.0

Release candidate fixes.
`;
  strictEqual(changelogEntry(changelog, '3.1.0'), 'Newer entry.');
  strictEqual(changelogEntry(changelog, '3.0.0'), 'Release candidate fixes.');
});

describe(writeProvenance.name, () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'provenance-test-'));
  after(() => rmSync(directory, { recursive: true }));

  const answering =
    (verify: () => string): Run =>
    (program, args, options) => {
      if (program === 'npm') {
        strictEqual(args[1], '@a/b@1.0.0');
        strictEqual(options?.cwd, directory);
        return 'a-b-1.0.0.tgz\n';
      }
      strictEqual(args[2], path.join(directory, 'a-b-1.0.0.tgz'));
      return verify();
    };

  test('writes the bundle that verifies the tarball on npm', async () => {
    const bundle = { dsseEnvelope: { payload: 'signed' } };
    const file = await writeProvenance(
      '@a/b@1.0.0',
      'OpenINF/sdk',
      directory,
      answering(() => JSON.stringify([{ attestation: { bundle } }], null, 2))
    );
    strictEqual(path.basename(file), 'provenance.intoto.jsonl');
    strictEqual(readFileSync(file, 'utf8'), `${JSON.stringify(bundle)}\n`);
  });

  test('refuses a tarball that nothing verifies', async () => {
    const attempt = async (verify: () => string) =>
      writeProvenance(
        '@a/b@1.0.0',
        'OpenINF/sdk',
        directory,
        answering(verify)
      );
    await rejects(
      attempt(() => {
        throw new Error('no attestations found');
      }),
      /no attestations found/
    );
    await rejects(
      attempt(() => '[]'),
      /No provenance for the @a\/b@1\.0\.0/
    );
  });
});

describe(retry.name, () => {
  test('tries again until the last wait, then gives up', async () => {
    let tries = 0;
    const third = async () => {
      tries += 1;
      if (tries < 3) throw new Error('not yet');
      return tries;
    };
    strictEqual(await retry(third, [0, 0]), 3);
    tries = 0;
    await rejects(retry(third, [0]), /not yet/);
  });
});
