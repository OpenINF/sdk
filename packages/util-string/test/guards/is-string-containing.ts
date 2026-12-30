// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { toStandardSchema } from '@openinf/util-core';

import { isStringContaining } from '../../src/guards/is-string-containing';

function checkStringContainingTypes(value: string, substring: string): void {
  // A string without the substring is still possible, so `value` is still a
  // string, whether or not the compiler knows what the substring is.
  if (!isStringContaining('foo')(value)) void value.length;
  if (!isStringContaining(substring)(value)) void value.length;

  if (isStringContaining('foo')(value)) {
    const containing: `${string}foo${string}` = value;
    if (!isStringContaining('bar')(value)) void value.length;
    void containing;
  }
}
void checkStringContainingTypes;

describe(isStringContaining.name, () => {
  const isStringContainingFoo = isStringContaining('foo');

  it('should detect a string containing the substring', () => {
    assert.strictEqual(isStringContainingFoo('foobar'), true);
  });

  it('should reject a string not containing the substring', () => {
    assert.strictEqual(isStringContainingFoo('barbaz'), false);
  });

  it('should reject non-string values', () => {
    assert.strictEqual(isStringContainingFoo(42), false);
  });

  it('should set an expectation describing the substring', () => {
    const expectation = isStringContainingFoo.expectation as () => string;
    assert.strictEqual(expectation(), "contain 'foo'");
  });

  it('should have no pattern for half of a character', () => {
    const jsonSchema = (substring: string): object => {
      const { $schema: _, ...rest } = toStandardSchema(
        isStringContaining(substring)
      )['~standard'].jsonSchema.input({ target: 'draft-07' });
      return rest;
    };
    const pattern = '😀';
    assert.deepStrictEqual(jsonSchema(pattern), {
      type: 'string',
      pattern,
    });
    assert.deepStrictEqual(jsonSchema('\ud83d'), { type: 'string' });
  });
});
