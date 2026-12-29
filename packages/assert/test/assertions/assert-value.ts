// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  and,
  hasInterface,
  isArrayOf,
  isNumber as isNumberGuard,
  isRecordOf,
  isString,
} from '@openinf/util-core';

import { assertValue } from '../../src/assertions/assert-value';
import { AssertionError } from '../../src/errors/assertion-error';

/** Defined locally so these tests do not reach into another package. */
const isNumber = (value: unknown): value is number => typeof value === 'number';
// assertValue reads `.expectation` to build its message, as real guards carry.
(isNumber as unknown as { expectation: string }).expectation = 'be a number';

describe(assertValue.name, () => {
  it('should not throw when the value satisfies the guard', () => {
    assert.doesNotThrow(() => assertValue(isNumber, 1));
  });

  it('should throw when the value fails the guard', () => {
    assert.throws(
      () => assertValue(isNumber, 'x'),
      /Expected value to be a number but received: 'x'/
    );
  });

  it('should use the provided name in the error message', () => {
    assert.throws(
      () => assertValue(isNumber, 'x', 'myVar'),
      /Expected .myVar. to be a number but received: 'x'/
    );
  });

  it('should use the provided expectation to override the default', () => {
    assert.throws(
      () => assertValue(isNumber, 'x', 'myVar', 'be a numeric value'),
      /Expected .myVar. to be a numeric value but received: 'x'/
    );
  });

  it('should support a validator factory', () => {
    const factory = (): typeof isNumber => isNumber;
    assert.doesNotThrow(() => assertValue(factory, 5));
    assert.throws(() => assertValue(factory, 'x'));
  });

  it('should truncate long values in the error message', () => {
    const longStr = 'a'.repeat(200);
    assert.throws(() => assertValue(isNumber, longStr), /\.\.\.$/);
  });

  it('should JSON.stringify plain objects', () => {
    assert.throws(() => assertValue(isNumber, { a: 1 }), /received: \{"a":1\}/);
  });

  it('should report circular objects with an AssertionError', () => {
    const circular: Record<string, unknown> = {};
    circular['self'] = circular;

    assert.throws(
      () => assertValue(isNumber, circular),
      (error: unknown) =>
        error instanceof AssertionError && /Circular/.test(error.message)
    );
  });

  it('should report objects containing bigints with an AssertionError', () => {
    assert.throws(
      () => assertValue(isNumber, { value: 1n }),
      (error: unknown) =>
        error instanceof AssertionError && /1n/.test(error.message)
    );
  });

  it('should survive hostile value conversion', () => {
    const hostile = {
      [Symbol.toPrimitive](): never {
        throw new Error('conversion failed');
      },
      toJSON(): never {
        throw new Error('serialization failed');
      },
    };

    assert.throws(
      () => assertValue(isNumber, hostile),
      (error: unknown) => error instanceof AssertionError
    );
  });

  it('should name the parts of an object that are wrong', () => {
    const isArticle = hasInterface<{ title: string; tags: string[] }>(
      'Article',
      { title: isString, tags: isArrayOf(isString) }
    );
    assert.throws(
      () => assertValue(isArticle, { title: 1, tags: ['a', 2] }, 'article'),
      /to implement 'Article' but received: \{.*\} \(.title. has to be a string; .tags\[1\]. has to be a string\)$/
    );
  });

  it('should write the way to a nested part as code would', () => {
    const isScores = isRecordOf(
      hasInterface<{ points: number }>('Score', { points: isNumberGuard })
    );
    assert.throws(
      () =>
        assertValue(isScores, { ada: { points: '1' }, 'b c': { points: 'x' } }),
      /\(.ada\.points. has to be a number; .\["b c"\]\.points. has to be a number\)$/
    );
  });

  it('should name three parts at most', () => {
    assert.throws(
      () => assertValue(isArrayOf(isString), [1, 2, 3, 4, 5]),
      /\(.\[0\]. has[^;]+; .\[1\]. has[^;]+; .\[2\]. has[^;]+; and more\)$/
    );
    assert.throws(
      () => assertValue(isArrayOf(isString), [1, 2, 3]),
      /\[2\]. has to be a string\)$/
    );
  });

  it('should not count the value itself among the three', () => {
    assert.throws(
      () => assertValue(and(isString, isArrayOf(isString)), [1, 2, 3, 4, 5]),
      /\(.\[0\]. has[^;]+; .\[1\]. has[^;]+; .\[2\]. has[^;]+; and more\)$/
    );
  });

  it('should keep a symbol with a line break on one line', () => {
    const key = Symbol('a\nb');
    assert.throws(
      () =>
        assertValue(hasInterface('Keyed', { [key]: isString }), { [key]: 1 }),
      /.\[Symbol\(a\\nb\)\]. has to be a string\)$/
    );
  });

  it('should add nothing when the value itself is what is wrong', () => {
    assert.throws(
      () => assertValue(isArrayOf(isString), 'x'),
      /but received: 'x'$/
    );
  });

  it('should keep a long or broken key on one short line', () => {
    const key = `a\n${'b'.repeat(500)}`;
    assert.throws(
      () => assertValue(isRecordOf(isString), { [key]: 1 }),
      (error: unknown) =>
        error instanceof AssertionError &&
        !error.message.includes('\n') &&
        error.message.length < 400
    );
  });

  it('should still throw its own error when a part cannot be read again', () => {
    let reads = 0;
    const value = {
      get title(): unknown {
        reads += 1;
        if (reads > 1) throw new Error('read twice');
        return 1;
      },
    };
    const isTitled = hasInterface<{ title: string }>('Titled', {
      title: isString,
    });
    assert.throws(() => assertValue(isTitled, value), AssertionError);
  });
});
