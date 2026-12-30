// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { map } from '../../src/helpers/map';

describe(map.name, () => {
  it('should translate each element of an array-like', () => {
    assert.deepStrictEqual(
      map([1, 2, 3], (x) => x * 2),
      [2, 4, 6]
    );
  });

  it('should translate each own enumerable key of an object', () => {
    assert.deepStrictEqual(
      map({ a: 1, b: 2 }, (v, k) => `${k}:${v}`),
      ['a:1', 'b:2']
    );
  });

  it('should omit results that are null or undefined', () => {
    assert.deepStrictEqual(
      map<number, number | null>([1, 2, 3], (x) => (x === 2 ? null : x)),
      [1, 3]
    );
  });

  it('should flatten one level of nested arrays produced by the callback', () => {
    const result = map([1, 2], (x) => [x, x]);
    const first: number = result[0] ?? 0;
    // @ts-expect-error The return type reflects the one-level flattening.
    const nested: number[] = result[0];
    void first;
    void nested;
    assert.deepStrictEqual(result, [1, 1, 2, 2]);
  });

  it('should type mixed, nested, and nullish results after one flat level', () => {
    const mixed = map([1, 2], (x) => (x === 1 ? [x] : `${x}`));
    const mixedElement: number | string = mixed[0] ?? '';
    void mixedElement;

    const nested = map([1], (x) => [[x]]);
    const nestedElement: number[] = nested[0] ?? [];
    void nestedElement;

    const withoutNull = map([1, 2], (x) => (x === 1 ? x : null));
    const number: number = withoutNull[0] ?? 0;
    void number;
  });

  it('should pass the extra argument through to the callback', () => {
    assert.deepStrictEqual(
      map([1, 2], (x, _i, arg) => x + (arg as number), 10),
      [11, 12]
    );
  });

  it('should map over an object an interface describes', () => {
    interface User {
      name: string;
      age: number;
    }
    const user: User = { name: 'Ada', age: 36 };
    const mapped: string[] = map(user, (value: string | number, key) =>
      [key, value].join('=')
    );
    assert.deepStrictEqual(mapped, ['name=Ada', 'age=36']);
    const letters = new Map([['a', 1]]);
    // @ts-expect-error -- a Map has no enumerable properties to map over.
    const mappedLetters = map(letters, (value) => value);
    assert.deepStrictEqual(mappedLetters, []);
  });

  it('should pass the values of every member of a union', () => {
    interface Count {
      kind: 'count';
      count: number;
    }
    interface Name {
      kind: 'name';
      name: string;
    }
    const value = { kind: 'count', count: 1 } as Count | Name;
    const mapped: (string | number)[] = map(value, (each) => each);
    // @ts-expect-error -- the value under `count` is a number.
    const strings: string[] = map(value, (each) => each);
    assert.deepStrictEqual(mapped, strings);
  });

  it('should refuse an object whose length may make it array-like', () => {
    interface Rope {
      name: string;
      length: number;
    }
    const rope: Rope = { name: 'main', length: 1 };
    // @ts-expect-error -- it is read by index, and has nothing there.
    const mapped = map(rope, (value) => String(value));
    assert.deepStrictEqual(mapped, ['undefined']);
  });
});
