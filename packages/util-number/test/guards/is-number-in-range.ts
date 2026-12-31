// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { hasInterface, type Tagged } from '@openinf/util-core';

import { isIntegerInRange } from '../../src/guards/is-integer-in-range';
import { isNumberInRange } from '../../src/guards/is-number-in-range';

type Percentage = Tagged<number, '__Percentage__'>;

function checkInRangeTypes(value: number): void {
  if (!isNumberInRange(0, 1)(value)) void value.toFixed();
  if (isNumberInRange<Percentage>(0, 100)(value)) {
    const percentage: Percentage = value;
    void percentage;
  }
  hasInterface<{ port: number }>('Server', { port: isIntegerInRange(1) });
}
void checkInRangeTypes;

describe(isNumberInRange.name, () => {
  it('should accept the limits and what is between them', () => {
    const isPercentage = isNumberInRange(0, 100);
    assert.strictEqual(isPercentage(0), true);
    assert.strictEqual(isPercentage(12.5), true);
    assert.strictEqual(isPercentage(100), true);
    assert.strictEqual(isPercentage(-0.1), false);
    assert.strictEqual(isPercentage(100.1), false);
    assert.strictEqual(isPercentage('50'), false);
    assert.strictEqual(isPercentage(50n), false);
  });

  it('should refuse what is not finite, with or without limits', () => {
    for (const value of [NaN, Infinity, -Infinity]) {
      assert.strictEqual(isNumberInRange(-Infinity)(value), false);
      assert.strictEqual(isNumberInRange(0)(value), false);
      assert.strictEqual(isNumberInRange(-Infinity, 0)(value), false);
    }
  });

  it('should say which limits there are', () => {
    const { expectation } = isNumberInRange(0, 1.5);
    assert.strictEqual(expectation, 'be a finite number from 0 to 1.5');
    assert.strictEqual(
      isNumberInRange(2).expectation,
      'be a finite number of at least 2'
    );
    assert.strictEqual(
      isNumberInRange(-Infinity, 2).expectation,
      'be a finite number of at most 2'
    );
    assert.strictEqual(
      isNumberInRange(-Infinity).expectation,
      'be a finite number'
    );
  });

  it('should refuse limits with no number between them', () => {
    for (const [min, max] of [
      [2, 1],
      [NaN, 1],
      [0, NaN],
      [Infinity, Infinity],
      [-Infinity, -Infinity],
    ] as const) {
      assert.throws(() => isNumberInRange(min, max), RangeError);
      assert.throws(() => isIntegerInRange(min, max), RangeError);
    }
  });
});

describe(isIntegerInRange.name, () => {
  it('should accept only the integers within the limits', () => {
    const isPort = isIntegerInRange(1, 65_535);
    assert.strictEqual(isPort(1), true);
    assert.strictEqual(isPort(65_535), true);
    assert.strictEqual(isPort(0), false);
    assert.strictEqual(isPort(65_536), false);
    assert.strictEqual(isPort(80.5), false);
    assert.strictEqual(isPort.expectation, 'be an integer from 1 to 65535');
    assert.deepStrictEqual(isPort.jsonSchema, {
      type: 'integer',
      minimum: 1,
      maximum: 65_535,
    });
  });

  it('should refuse limits with no integer between them', () => {
    assert.throws(() => isIntegerInRange(0.1, 0.9), {
      name: 'RangeError',
      message:
        'Expected limits to have an integer between them, but got 0.1 and 0.9',
    });
    assert.strictEqual(isIntegerInRange(0.5, 1.5)(1), true);
    assert.strictEqual(isNumberInRange(0.1, 0.9)(0.5), true);
  });
});
