// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isStringOfLength } from '../../src/guards/is-string-of-length';

function checkStringOfLengthTypes(value: string): void {
  if (!isStringOfLength(1)(value)) void value.length;
}
void checkStringOfLengthTypes;

describe(isStringOfLength.name, () => {
  it('should accept strings within the limits only', () => {
    const isUserName = isStringOfLength(3, 5);
    const answers = ['ab', 'abc', 'abcde', 'abcdef'].map(isUserName);
    assert.deepStrictEqual(answers, [false, true, true, false]);
    assert.strictEqual(isUserName(['a', 'b', 'c']), false);
    assert.strictEqual(isUserName({ length: 3 }), false);
  });

  it('should count characters, not halves of them', () => {
    // As many of each as every limit up to 6 can be next to.
    for (let min = 0; min <= 6; min += 1) {
      for (let max = min; max <= 6; max += 1) {
        const guard = isStringOfLength(min, max);
        for (let count = 0; count <= 13; count += 1) {
          const isWithin = count >= min && count <= max;
          for (const each of ['a', '😀', '\ud83d']) {
            assert.strictEqual(guard(each.repeat(count)), isWithin);
          }
        }
      }
    }
  });

  it('should say which limits there are', () => {
    const expected: [number, number, string][] = [
      [0, Infinity, 'be a string'],
      [1, Infinity, 'be a string of at least 1 character'],
      [2, Infinity, 'be a string of at least 2 characters'],
      [0, 1, 'be a string of at most 1 character'],
      [4, 4, 'be a string of exactly 4 characters'],
      [3, 20, 'be a string of 3 to 20 characters'],
    ];
    for (const [min, max, expectation] of expected) {
      assert.strictEqual(isStringOfLength(min, max).expectation, expectation);
    }
  });

  it('should refuse limits that no string can be within', () => {
    for (const [min, max] of [
      [-1, 1],
      [2, 1],
      [0.5, 1],
      [0, 1.5],
      [NaN, 1],
      [0, NaN],
      [Infinity, Infinity],
    ] as const) {
      assert.throws(() => isStringOfLength(min, max), RangeError);
    }
  });
});
