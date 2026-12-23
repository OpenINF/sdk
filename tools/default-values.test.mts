/**
 * @file Tests for the default value column of the API reference.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/default-values.test
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { blankMissingDefaults } from './default-values.mjs';

const HEADER = [
  '| Parameter | Type | Default value | Description |',
  '| ------ | ------ | ------ | ------ |',
];

describe('blankMissingDefaults', () => {
  it('leaves a dash where a parameter has no default', () => {
    const row = '| `value` | `unknown` | `undefined` | The value. |';
    assert.equal(
      blankMissingDefaults([...HEADER, row].join('\n')),
      [...HEADER, '| `value` | `unknown` | - | The value. |'].join('\n')
    );
  });

  it('reads past an escaped pipe in the type', () => {
    const row = '| `a` | `string` \\| `undefined` | `undefined` | A. |';
    assert.equal(
      blankMissingDefaults([...HEADER, row].join('\n')),
      [...HEADER, '| `a` | `string` \\| `undefined` | - | A. |'].join('\n')
    );
  });

  it('leaves a table in a code block alone, and corrects the one after', () => {
    const row = '| `value` | `unknown` | `undefined` | The value. |';
    const example = ['````markdown', '```', ...HEADER, row, '```', '````'];
    assert.equal(
      blankMissingDefaults([...example, '', ...HEADER, row].join('\n')),
      [
        ...example,
        '',
        ...HEADER,
        '| `value` | `unknown` | - | The value. |',
      ].join('\n')
    );
  });

  it('keeps a default, and every other table, as it is', () => {
    const page = [
      ...HEADER,
      '| `min` | `number` | `0` | The least. |',
      '',
      '| Property | Type | Description |',
      '| ------ | ------ | ------ |',
      '| `a` | `undefined` | `undefined` |',
    ].join('\n');
    assert.equal(blankMissingDefaults(page), page);
  });
});
