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
      new Proxy(
        {},
        {
          ownKeys: () => {
            throw new Error('unreadable');
          },
        }
      ),
      cycle,
    ]) {
      assert.strictEqual(isJSONValue(value), false);
    }
  });

  it('should refuse a getter, which could change what was checked', () => {
    const shared: Record<string, unknown> = {};
    const spoiled = {
      first: shared,
      get after() {
        shared['self'] = shared;
        return 0;
      },
    };
    assert.strictEqual(isJSONValue(spoiled), false);
    // Refused without being run.
    assert.deepStrictEqual(shared, {});

    let calls = 0;
    const run = () => (calls += 1);
    const element = Object.defineProperty([1], '0', { get: run });
    assert.strictEqual(isJSONValue(element), false);
    const hidden = Object.defineProperty({ a: 1 }, 'toJSON', { get: run });
    assert.strictEqual(isJSONValue(hidden), false);
    const setter = Object.defineProperty({}, 'a', {
      enumerable: true,
      set: run,
    });
    assert.strictEqual(isJSONValue(setter), false);
    // Counted, since the guard would catch an error.
    assert.strictEqual(calls, 0);
  });

  it('should go by what a proxy answers, not by how it describes it', () => {
    const answerWith = (answer: unknown): ProxyHandler<object> => ({
      get: (target, key, receiver) =>
        key === 'a' || key === '0'
          ? answer
          : (Reflect.get(target, key, receiver) as unknown),
    });
    for (const target of [{ a: 1 }, [1]]) {
      assert.strictEqual(isJSONValue(new Proxy(target, answerWith(1n))), false);
      assert.strictEqual(isJSONValue(new Proxy(target, answerWith(2))), true);
    }
  });

  it('should check an object reached along many paths once', () => {
    let node: unknown = 1;
    for (let depth = 0; depth < 60; depth += 1) node = [node, node];
    assert.strictEqual(isJSONValue(node), true);
  });
});
