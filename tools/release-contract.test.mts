/**
 * @file Tests for what each job of the release may do, and what it runs.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/release-contract.test
 */
import { deepStrictEqual, match, ok, strictEqual } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { validateCommitMessage } from '../build/shared/commit-message.mts';

const root = fileURLToPath(new URL('..', import.meta.url));

function jobsOf(file: string): Map<string, string> {
  // Comments go, because one can name a permission without granting it.
  const workflow = readFileSync(join(root, '.github/workflows', file), 'utf8')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('#'))
    .map((line) => line.split(' # ')[0])
    .join('\n');
  const [, jobs = ''] = workflow.split(/^jobs:\n/m);
  return new Map(
    jobs
      .split(/^(?= {2}[\w-]+:\n)/m)
      .map((text) => [text.trim().split(':')[0] ?? '', text])
  );
}

const release = jobsOf('release.yml');
const build = jobsOf('build-packages.yml');

const installs = (job: string) => /\b(?:pnpm|npx|npm) /.test(job);

describe('the release workflow', () => {
  test('reads as the jobs it is made of', () => {
    deepStrictEqual(
      [...release.keys()],
      ['version', 'build', 'publish', 'github-releases', 'api-docs']
    );
    deepStrictEqual([...build.keys()], ['pack', 'attest']);
  });

  test('never installs where it can sign or publish', () => {
    for (const [name, job] of [...release, ...build]) {
      if (!installs(job)) continue;
      ok(!job.includes('id-token:'), `${name} installs and can publish`);
      ok(!job.includes('attestations:'), `${name} installs and can sign`);
    }
    const trusted = [...release, ...build]
      .filter(([, job]) => job.includes('id-token: write'))
      .map(([name]) => name);
    deepStrictEqual(trusted, ['build', 'publish', 'attest']);
  });

  test('uses no package cache in any job', () => {
    for (const [name, job] of [...release, ...build]) {
      ok(!/actions\/cache|^ +cache:/m.test(job), `${name} uses a cache`);
      const setups = job.split('actions/setup-node@').length - 1;
      const uncached = job.split('package-manager-cache: false').length - 1;
      strictEqual(uncached, setups, `${name} leaves setup-node's cache on`);
    }
  });

  test('publishes only from main, and only with no changesets pending', () => {
    match(
      release.get('version') ?? '',
      /if: github\.ref == 'refs\/heads\/main'/
    );
    match(
      release.get('build') ?? '',
      /needs: version\n\s+if: needs\.version\.outputs\.has-changesets == 'false'/
    );
    match(release.get('publish') ?? '', /needs: build\n/);
    match(release.get('github-releases') ?? '', /needs: publish\n/);
    match(release.get('api-docs') ?? '', /needs: publish\n/);
  });

  test('checks the provenance before it publishes', () => {
    const job = release.get('publish') ?? '';
    const checked = job.indexOf('gh attestation verify');
    const published = job.indexOf('node tools/publish-tarballs.mts');
    ok(checked !== -1 && checked < published);
  });

  test('takes no input into the build, which provenance would not record', () => {
    const workflow = readFileSync(
      join(root, '.github/workflows/build-packages.yml'),
      'utf8'
    );
    ok(!/^ +(?:inputs|secrets):/m.test(workflow));
  });
});

test('the generated release PR and commit satisfy repository policy', () => {
  const job = release.get('version') ?? '';
  for (const input of ['commit-message', 'pr-title']) {
    const found = new RegExp(`^\\s+${input}: '([^']+)'$`, 'm').exec(job);
    strictEqual(typeof found?.[1], 'string', `missing ${input}`);
    deepStrictEqual(validateCommitMessage(found?.[1] ?? ''), []);
  }
});
