/**
 * @file Tests for publishing tarballs that another job has built.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/publish-tarballs.test
 */
import {
  deepStrictEqual,
  ok,
  rejects,
  strictEqual,
  throws,
} from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  alreadySent,
  checkTarballs,
  isPublished,
  publishArguments,
  publishOrder,
  publishTarballs,
  waitUntilServed,
  type Tarball,
} from './publish-tarballs.mts';

function tarball(name: string, dependencies: string[] = [], version = '3.0.0') {
  return {
    file: `/tarballs/${name}.tgz`,
    manifest: {
      name,
      version,
      dependencies: Object.fromEntries(dependencies.map((d) => [d, version])),
    },
  } satisfies Tarball;
}

const util = tarball('util', ['errors', 'core']);
const errors = tarball('errors', ['core']);
const core = tarball('core', ['somebody-elses']);
const names = (tarballs: Tarball[]) => tarballs.map((t) => t.manifest.name);

describe(publishOrder.name, () => {
  test('puts every package after the ones it depends on', () => {
    deepStrictEqual(names(publishOrder([util, errors, core])), [
      'core',
      'errors',
      'util',
    ]);
  });

  test('refuses a cycle', () => {
    throws(
      () => publishOrder([tarball('a', ['b']), tarball('b', ['a'])]),
      /Circular dependency: a, b/
    );
  });
});

describe(publishTarballs.name, () => {
  test('publishes only what the registry lacks', async () => {
    const sent: string[] = [];
    const result = await publishTarballs([util, errors, core], {
      has: async (name) => name === 'core',
      publish: ({ manifest }) => sent.push(manifest.name),
      served: async () => {},
    });
    deepStrictEqual(sent, ['errors', 'util']);
    deepStrictEqual(result, {
      published: ['errors@3.0.0', 'util@3.0.0'],
      skipped: ['core@3.0.0'],
    });
  });

  test('waits for what a package needs, and at the end for the rest', async () => {
    const steps: string[] = [];
    const extra = tarball('extra', ['core']);
    await publishTarballs([util, errors, core, extra], {
      has: async () => false,
      publish: ({ manifest }) => steps.push(`send ${manifest.name}`),
      served: async (name) => {
        steps.push(`await ${name}`);
      },
    });
    deepStrictEqual(steps, [
      'send core',
      'await core',
      'send errors',
      'send extra',
      'await errors',
      'send util',
      'await extra',
      'await util',
    ]);
  });

  test('sends nothing that needs a version npm does not serve', async () => {
    const sent: string[] = [];
    await rejects(
      publishTarballs([util, errors, core], {
        has: async () => false,
        publish: ({ manifest }) => sent.push(manifest.name),
        served: async () => {
          throw new Error('not served');
        },
      }),
      /not served/
    );
    deepStrictEqual(sent, ['core']);
  });

  test('stops at the first failure', async () => {
    const tried: string[] = [];
    await rejects(
      publishTarballs([util, errors, core], {
        has: async () => false,
        publish: ({ manifest }) => {
          tried.push(manifest.name);
          if (manifest.name === 'errors') throw new Error('ENEEDAUTH');
        },
        served: async () => {},
      }),
      /ENEEDAUTH/
    );
    deepStrictEqual(tried, ['core', 'errors']);
  });
});

describe(checkTarballs.name, () => {
  const workspace = [util, errors, core].map((t) => t.manifest);

  test('accepts one tarball for each public package', () => {
    checkTarballs(
      [core, util, errors],
      [...workspace, { name: 'internal', version: '0.0.0', private: true }]
    );
  });

  test('refuses a missing, extra, or misversioned one', () => {
    for (const tarballs of [
      [core, util],
      [core, util, errors, tarball('surprise')],
      [core, util, tarball('errors', [], '3.0.1')],
    ]) {
      throws(() => checkTarballs(tarballs, workspace), /not this workspace/);
    }
  });
});

describe(publishArguments.name, () => {
  test('asks for provenance on the public registry', () => {
    const args = publishArguments(core);
    ok(args.includes('--provenance'));
    ok(args.includes('--registry=https://registry.npmjs.org/'));
    ok(!args.some((argument) => argument.startsWith('--tag')));
  });

  test('keeps a prerelease off `latest`', () => {
    for (const [version, tag] of [
      ['3.1.0-next.0', 'next'],
      ['3.1.0-beta', 'beta'],
      ['3.1.0-0', 'next'],
      ['3.1.0-rc-1.2+build-5', 'rc-1'],
    ] as const) {
      ok(publishArguments(tarball('a', [], version)).includes(`--tag=${tag}`));
    }
    ok(
      !publishArguments(tarball('a', [], '3.1.0+build-5')).some((argument) =>
        argument.startsWith('--tag')
      )
    );
  });
});

describe(alreadySent.name, () => {
  test('tells a version npm has from any other refusal', () => {
    for (const [message, expected] of [
      [
        '409 Conflict - Cannot publish over previously staged version "3.0.0".',
        true,
      ],
      [
        'You cannot publish over the previously published versions: 3.0.0.',
        true,
      ],
      ['409 Conflict - Failed to save packument.', false],
      ['need auth This command requires you to be logged in', false],
    ] as const) {
      strictEqual(alreadySent(`npm error ${message}`), expected, message);
    }
  });
});

describe(isPublished.name, () => {
  const tarballUrl = 'https://registry.npmjs.org/@a/b/-/b-1.0.0.tgz';
  const answering = (metadata: number, file: number) => async (url: unknown) =>
    url === tarballUrl
      ? new Response(null, { status: file })
      : Response.json(
          { versions: { '1.0.0': { dist: { tarball: tarballUrl } } } },
          { status: metadata }
        );

  test('needs both the metadata and the files', async () => {
    strictEqual(await isPublished('@a/b', '1.0.0', answering(200, 200)), true);
    strictEqual(await isPublished('@a/b', '1.0.0', answering(200, 404)), false);
    strictEqual(await isPublished('@a/b', '1.0.1', answering(200, 200)), false);
    strictEqual(await isPublished('@a/b', '1.0.0', answering(404, 200)), false);
  });

  test('tells a missing version from a failure to ask', async () => {
    await rejects(isPublished('@a/b', '1.0.0', answering(503, 200)), /503/);
    await rejects(isPublished('@a/b', '1.0.0', answering(200, 503)), /503/);
  });
});

describe(waitUntilServed.name, () => {
  test('outlasts versions that are missing and requests that fail', async () => {
    let tries = 0;
    await waitUntilServed(
      'a@3.0.0',
      async () => {
        tries += 1;
        if (tries === 2) throw new Error('503');
        return tries === 4;
      },
      { poll: 0 }
    );
    strictEqual(tries, 4);
  });

  test('gives up in the end, and says why', async () => {
    await rejects(
      waitUntilServed(
        'a@3.0.0',
        async () => {
          throw new Error('503');
        },
        { patience: 0, poll: 0 }
      ),
      /accepted a@3\.0\.0 .*503.*Re-run the failed jobs/
    );
  });
});
