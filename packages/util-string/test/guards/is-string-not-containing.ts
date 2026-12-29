// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { toStandardSchema } from '@openinf/util-core';

import {
  isStringNotContaining,
  type StringNotContaining,
} from '../../src/guards/is-string-not-containing';

function checkStringNotContainingTypes(
  value: string,
  substring: string,
  either: 'foo' | 'bar'
): void {
  // A string with the substring is still possible, so `value` is still a
  // string, whether or not the compiler knows what the substring is.
  if (!isStringNotContaining('foo')(value)) void value.length;
  if (!isStringNotContaining(substring)(value)) void value.length;
  if (
    isStringNotContaining('foo')(value) &&
    !isStringNotContaining('bar')(value)
  ) {
    void value.length;
  }
  if (isStringNotContaining(either)(value)) {
    // @ts-expect-error -- only one of the two was looked for.
    const withoutBar: StringNotContaining<'bar'> = value;
    void withoutBar;
  }
}
void checkStringNotContainingTypes;

describe(isStringNotContaining.name, () => {
  const isStringNotContainingFoo = isStringNotContaining('foo');

  it('should detect a string not containing the substring', () => {
    assert.strictEqual(isStringNotContainingFoo('barbaz'), true);
  });

  it('should reject a string containing the substring', () => {
    assert.strictEqual(isStringNotContainingFoo('foobar'), false);
  });

  it('should reject non-string values', () => {
    assert.strictEqual(isStringNotContainingFoo(42), false);
  });

  it('should set an expectation describing the substring', () => {
    const expectation = isStringNotContainingFoo.expectation as () => string;
    assert.strictEqual(expectation(), "not contain 'foo'");
  });

  it('should have no pattern for half of a character', () => {
    const jsonSchema = (substring: string): object => {
      const { $schema: _, ...rest } = toStandardSchema(
        isStringNotContaining(substring)
      )['~standard'].jsonSchema.input({ target: 'draft-07' });
      return rest;
    };
    const pattern = '😀';
    assert.deepStrictEqual(jsonSchema(pattern), {
      type: 'string',
      not: { pattern },
    });
    assert.deepStrictEqual(jsonSchema('\ud83d'), { type: 'string' });
  });
});
