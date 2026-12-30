// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  create,
  equalOwnProperties,
  getAllKeys,
  getEntries,
  getOwnKeys,
  getProperty,
  objectsEqualShallow,
  ownProperty,
} from '../src/index';

interface User {
  name: string;
  age?: number;
}

class Point {
  public x = 1;
  public y = 2;
}

const user: User = { name: 'Ada', age: 36 };

describe('objects an interface or a class describes', () => {
  it('should be read key by key', () => {
    assert.deepStrictEqual(getOwnKeys(user), ['name', 'age']);
    assert.deepStrictEqual(getOwnKeys(new Point()), ['x', 'y']);
    assert.strictEqual(getAllKeys(new Point())[0], 'x');

    const entries: [string, string | number | undefined][] = getEntries(user);
    assert.deepStrictEqual(entries, [
      ['name', 'Ada'],
      ['age', 36],
    ]);
    const coordinates: [string, number][] = getEntries(new Point());
    assert.strictEqual(coordinates.length, 2);
  });

  it('should give unknown values where the type names no key', () => {
    const value: object = user;
    const entries = getEntries(value);
    // @ts-expect-error -- the value is unknown, not never.
    const first: string | undefined = entries[0]?.[1];
    assert.strictEqual(first, 'Ada');
  });

  it('should be compared', () => {
    const same: User = { age: 36, name: 'Ada' };
    assert.strictEqual(equalOwnProperties(user, same), true);
    assert.strictEqual(objectsEqualShallow(user, same), true);
    assert.strictEqual(
      equalOwnProperties(new Point(), new Point(), (a, b) => a + 1 === b + 1),
      true
    );
  });

  it('should serve as a prototype and as properties', () => {
    const made = create(new Point(), user);
    assert.strictEqual(made['name'], 'Ada');
    assert.strictEqual(made['x'], 1);
  });

  it('should have optional properties read', () => {
    const age: number | undefined = getProperty(user, 'age');
    const name: string | undefined = ownProperty(user, 'name');
    assert.strictEqual(age, 36);
    assert.strictEqual(name, 'Ada');
    // @ts-expect-error -- there is no such property.
    assert.strictEqual(ownProperty(user, 'email'), undefined);
  });

  it('should still take explicit type arguments', () => {
    assert.strictEqual(getEntries<number>({ a: 1 }).length, 1);
    assert.strictEqual(getProperty<'a', number>({ a: 1 }, 'a'), 1);
    assert.strictEqual(equalOwnProperties<number>({ a: 1 }, { a: 1 }), true);
  });

  it('should not include iterables, whose contents are not properties', () => {
    // @ts-expect-error -- a Map has no enumerable properties.
    assert.deepStrictEqual(getEntries(new Map([['a', 1]])), []);
    // @ts-expect-error -- a Set has no enumerable properties.
    assert.deepStrictEqual(getOwnKeys(new Set([1])), []);
    // @ts-expect-error -- the keys of an array are its indices.
    assert.deepStrictEqual(getOwnKeys(['a']), ['0']);
    // @ts-expect-error -- these two would count as equal.
    assert.strictEqual(objectsEqualShallow(new Set([1]), new Set([2])), true);
  });

  it('should give the values of every member of a union', () => {
    interface Count {
      kind: 'count';
      count: number;
    }
    interface Name {
      kind: 'name';
      name: string;
    }
    const value = { kind: 'count', count: 1 } as Count | Name;
    const entries: [string, string | number][] = getEntries(value);
    // @ts-expect-error -- the value under `count` is a number.
    const strings: [string, string][] = getEntries(value);
    assert.deepStrictEqual(entries, strings);
    assert.strictEqual(
      equalOwnProperties(value, value, (a: string | number, b) => a === b),
      true
    );
  });
});
