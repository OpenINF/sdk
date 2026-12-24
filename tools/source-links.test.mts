/**
 * @file Tests for finding where the API reference's symbols are defined.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/source-links.test
 */
import { deepStrictEqual } from 'node:assert/strict';
import { test } from 'node:test';

import { settleSources } from './source-links.mjs';

const url =
  'https://github.com/OpenINF/sdk/blob/abc/packages/util-core/src/a.ts';

const own = {
  name: 'isA',
  packageName: '@openinf/util-core',
  sources: [{ fileName: 'a.ts', line: 3, url: `${url}#L3` }],
};

test('names a source by its path in the repository', () => {
  deepStrictEqual(settleSources([own]).get(own), [
    { fileName: 'packages/util-core/src/a.ts', line: 3, url: `${url}#L3` },
  ]);
});

test('gives a re-export the source of what it re-exports', () => {
  const again = {
    name: 'isA',
    packageName: '@openinf/util',
    sources: [{ fileName: 'util-core/dist/cjs/a.d.ts', line: 9 }],
  };
  const settled = settleSources([again, own]);
  deepStrictEqual(settled.get(again), settled.get(own));
});

test('gives nothing rather than a source that cannot be linked to', () => {
  const lost = {
    name: 'isB',
    packageName: '@openinf/util',
    sources: [{ fileName: 'util-core/dist/cjs/b.d.ts', line: 1 }],
  };
  deepStrictEqual(settleSources([lost, own]).get(lost), []);
});
