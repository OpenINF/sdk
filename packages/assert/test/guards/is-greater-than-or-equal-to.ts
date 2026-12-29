// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isGreaterThanOrEqualTo } from '../../src/guards/is-greater-than-or-equal-to';

function comparableReturning(result: -1 | 0 | 1): { compareTo(): -1 | 0 | 1 } {
  return { compareTo: () => result };
}

describe(isGreaterThanOrEqualTo.name, () => {
  it('should use numeric comparison for plain values', () => {
    const guard = isGreaterThanOrEqualTo(5);
    assert.strictEqual(guard(6), true);
    assert.strictEqual(guard(5), true);
    assert.strictEqual(guard(4), false);
  });

  it('should reject values that relational comparison would coerce', () => {
    const validator = isGreaterThanOrEqualTo(1);
    assert.strictEqual(validator('2'), false);
    assert.strictEqual(validator(true), false);
  });

  it("should use a Comparable's compareTo method", () => {
    const guard = isGreaterThanOrEqualTo(0);
    assert.strictEqual(guard(comparableReturning(1)), true);
    assert.strictEqual(guard(comparableReturning(0)), true);
    assert.strictEqual(guard(comparableReturning(-1)), false);
  });

  it('should describe an expected value String cannot convert', () => {
    const { expectation } = isGreaterThanOrEqualTo(Object.create(null));
    assert.strictEqual(typeof expectation, 'function');
    if (typeof expectation === 'function') {
      assert.doesNotThrow(expectation);
    }
  });

  it('should go by the sign of what compareTo returns', () => {
    const guard = isGreaterThanOrEqualTo(0);
    assert.strictEqual(guard({ compareTo: () => 5 }), true);
    assert.strictEqual(guard({ compareTo: () => -5 }), false);
    assert.strictEqual(guard({ compareTo: () => undefined }), false);
    assert.strictEqual(guard({ compareTo: () => null }), false);
    assert.strictEqual(guard({ compareTo: () => Number.NaN }), false);
  });

  it('should answer false when compareTo throws', () => {
    const value = {
      compareTo(): never {
        throw new TypeError('not comparable');
      },
    };
    assert.strictEqual(isGreaterThanOrEqualTo(0)(value), false);
  });
});
