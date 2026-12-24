// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { omit } from '../../src/helpers/omit';

describe(omit.name, () => {
  it('should remove the given properties', () => {
    assert.deepStrictEqual(omit({ a: 1, b: 2, c: 3 }, ['b']), { a: 1, c: 3 });
  });

  it('should leave the object untouched when no properties match', () => {
    assert.deepStrictEqual(omit({ a: 1 }, ['z']), { a: 1 });
  });

  // Object.keys() (and therefore omit()) only sees own enumerable
  // properties, so non-enumerable properties are never candidates for
  // removal -- they're simply never visited.
  it('should not touch non-enumerable properties', () => {
    const obj: Record<string, unknown> = { a: 1 };
    Object.defineProperty(obj, 'hidden', {
      value: 'secret',
      enumerable: false,
    });

    const result = omit(obj, ['hidden']);

    assert.deepStrictEqual(result, { a: 1 });
    assert.strictEqual(
      Object.prototype.hasOwnProperty.call(result, 'hidden'),
      false
    );
  });

  it('should type the result without the properties removed', () => {
    interface User {
      name: string;
      password: string;
    }
    const user: User = { name: 'Ada', password: 'hunter2' };
    const shown = omit(user, ['password']);
    const name: string = shown.name;
    assert.strictEqual(name, 'Ada');
    // @ts-expect-error The property is gone, from the type as well.
    assert.strictEqual(shown.password, undefined);

    const counts: Record<string, number> = { a: 1, b: 2 };
    const names: string[] = ['b'];
    const rest: Record<string, number> = omit(counts, names);
    assert.deepStrictEqual(rest, { a: 1 });

    // Which of its properties are left is not known, so each may be missing.
    const some: { name?: string } = omit(user, names);
    assert.strictEqual(some.name, 'Ada');

    // A property named beside an index signature may be missing too.
    const labels: { [key: string]: string; name: string } = { name: 'Ada' };
    const left = omit(labels, ['name'] as string[]);
    // @ts-expect-error It was removed here, and the type allows for that.
    const missing: string = left.name;
    assert.strictEqual(missing, undefined);
  });

  it('should leave symbol keys out of the type as well', () => {
    const id = Symbol('id');
    const rest = omit({ [id]: 'x', a: 1, b: 2 }, ['a']);
    // @ts-expect-error It is not copied.
    assert.strictEqual(rest[id], undefined);
    assert.strictEqual(rest.b, 2);
  });

  it('should leave the keys it never copies out of the type', () => {
    const rest = omit({ prototype: 'x', a: 1, b: 2 }, ['a']);
    // @ts-expect-error It is not copied.
    assert.strictEqual(rest.prototype, undefined);
    assert.strictEqual(rest.b, 2);
  });

  it('should keep what is known beside an index signature or in a union', () => {
    const tally: { [name: string]: unknown; count: number } = { count: 1 };
    const names: string[] = ['other'];
    const count: number | undefined = omit(tally, names).count;
    assert.strictEqual(count, 1);

    type Either = { a: number; id: string } | { b: boolean; id: string };
    const either = { a: 1, id: 'x' } as Either;
    const rest = omit(either, names);
    const left: number | undefined = 'a' in rest ? rest.a : undefined;
    assert.strictEqual(left, 1);
  });

  it('should take a number for the property it names', () => {
    assert.deepStrictEqual(omit({ 1: 'a', 2: 'b' }, [1]), { 2: 'b' });
  });
});
