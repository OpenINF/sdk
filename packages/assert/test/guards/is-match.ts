// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { toStandardSchema } from '@openinf/util-core';

import { isMatch } from '../../src/guards/is-match';

type Foo = `foo${string}`;

function checkMatchTypes(value: string): void {
  // A string that does not match is still possible, so `value` is still one.
  if (!isMatch(/^foo/)(value)) void value.length;

  if (isMatch<Foo>(/^foo/)(value)) {
    const foo: Foo = value;
    if (!isMatch(/bar$/)(value)) void value.length;
    void foo;
  }
}
void checkMatchTypes;

describe(isMatch.name, () => {
  it('should match strings that satisfy the pattern', () => {
    const guard = isMatch(/^foo/);
    assert.strictEqual(guard('foobar'), true);
  });

  it('should reject strings that do not satisfy the pattern', () => {
    const guard = isMatch(/^foo/);
    assert.strictEqual(guard('barfoo'), false);
  });

  it('should reject non-string values', () => {
    const guard = isMatch(/^foo/);
    assert.strictEqual(guard(42), false);
    assert.strictEqual(guard(null), false);
  });

  it('should return the same result across calls for global patterns', () => {
    const pattern = /foo/g;
    const guard = isMatch(pattern);

    assert.strictEqual(guard('foo'), true);
    assert.strictEqual(guard('foo'), true);
    assert.strictEqual(guard('foo'), true);
    assert.strictEqual(pattern.lastIndex, 0);
  });

  it('should start sticky patterns at the beginning on every call', () => {
    const guard = isMatch(/foo/y);

    assert.strictEqual(guard('foo'), true);
    assert.strictEqual(guard('foo'), true);
    assert.strictEqual(guard('barfoo'), false);
  });

  it('should have a JSON Schema, with the pattern where it means the same', () => {
    const jsonSchema = (pattern: RegExp): object => {
      const { $schema: _, ...schema } = toStandardSchema(isMatch(pattern))[
        '~standard'
      ].jsonSchema.input({ target: 'draft-07' });
      return schema;
    };
    assert.deepStrictEqual(jsonSchema(/^\d{4}-\d{2}$/), {
      type: 'string',
      pattern: '^\\d{4}-\\d{2}$',
    });
    assert.deepStrictEqual(jsonSchema(/a/gu), { type: 'string', pattern: 'a' });
    // With `u`, nothing but syntax can be escaped.
    for (const pattern of [/a/i, new RegExp('\\-')]) {
      assert.deepStrictEqual(jsonSchema(pattern), { type: 'string' });
    }
  });
});
