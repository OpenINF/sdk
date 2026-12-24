// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isJSONValue } from '../../src/guards/is-json-value';

describe(isJSONValue.name, () => {
  it('should accept what JSON writes and reads back the same', () => {
    const shared = { a: 1 };
    for (const value of [
      null,
      true,
      '',
      0,
      -1.5,
      [],
      {},
      [1, ['a', { b: null }]],
      { a: { b: [false] } },
      [shared, shared],
    ]) {
      assert.strictEqual(isJSONValue(value), true);
      assert.deepStrictEqual(JSON.parse(JSON.stringify(value)), value);
    }
    assert.strictEqual(isJSONValue(Object.create(null)), true);
    // An index is written whether or not it is enumerable.
    const hidden = Object.defineProperty([1], '0', { enumerable: false });
    assert.strictEqual(isJSONValue(hidden), true);
  });

  it('should refuse what JSON changes, leaves out or throws for', () => {
    const cycle: Record<string, unknown> = {};
    cycle['self'] = { cycle };
    for (const value of [
      undefined,
      NaN,
      -Infinity,
      1n,
      Symbol(),
      () => {},
      new Date(),
      new Map(),
      new (class {})(),
      Object('a'),
      { a: undefined },
      [undefined],
      new Array(1),
      Object.assign([1], { a: 1 }),
      Object.assign(new Array(1), { a: 1 }),
      { [Symbol()]: 1 },
      { a: [{ b: new Set() }] },
      Object.assign(Object.defineProperty([1], '0', { enumerable: false }), {
        extra: 2,
      }),
      Object.assign([1], { '-1': 1 }),
      Object.assign([1], { 0.5: 1 }),
      Object.defineProperty({ a: 1 }, 'toJSON', { value: () => 'changed' }),
      Object.defineProperty([1], 'toJSON', { value: () => 'changed' }),
      Object.defineProperty([undefined], Symbol.iterator, {
        value: function* () {},
      }),
      new Proxy(Object.assign([1], { extra: 2 }), {
        ownKeys: () => ['extra', '0', 'length'],
      }),
      {
        get a(): unknown {
          throw new Error('unreadable');
        },
      },
      cycle,
    ]) {
      assert.strictEqual(isJSONValue(value), false);
    }
  });

  it('should check an object reached along many paths once', () => {
    let node: unknown = 1;
    for (let depth = 0; depth < 60; depth += 1) node = [node, node];
    assert.strictEqual(isJSONValue(node), true);
  });
});
