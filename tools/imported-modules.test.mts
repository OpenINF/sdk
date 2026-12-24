/**
 * @file Tests for the list of modules that a JavaScript module loads.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/imported-modules.test
 */

import assert from 'node:assert/strict';
import { it } from 'node:test';

import { importedModules } from './imported-modules.mts';

it('finds every way a module can name another', () => {
  const code = `
    import 'a';
    import b, { c } from 'b';
    export { d } from 'd';
    export * from 'e';
    export * as fs from 'node:fs';
    const f = async () => await import('f');
    const g = import(\`g\`);
  `;
  assert.deepStrictEqual(importedModules(code), [
    'a',
    'b',
    'd',
    'e',
    'node:fs',
    'f',
    'g',
  ]);
});

it('is not misled by strings, comments or names only known when run', () => {
  const code = `
    // import 'a';
    /** import { b } from 'b'; */
    const c = "import 'c'";
    const d = import(c);
    export { c };
  `;
  assert.deepStrictEqual(importedModules(code), []);
});
