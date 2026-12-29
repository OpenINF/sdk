// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '@openinf/util-core';

import { isInteger } from './is-integer';

/**
 * An integer that is odd.
 * @since 3.0.0
 * @category Numbers and Dates
 */
export type OddInteger = Tagged<number, '__OddInteger__'>;

/**
 * Detects whether `value` is an odd integer.
 * @since 3.0.0
 * @category Numbers and Dates
 * @param value The value to identify.
 * @returns `true` if `value` is an odd integer; else, `false`.
 * @example
 * ```ts
 * import { isOddInteger } from '@openinf/util-number';
 *
 * isOddInteger(3); // ↪ true
 *
 * isOddInteger(-3); // ↪ true
 *
 * isOddInteger(4); // ↪ false
 * ```
 */
export function isOddInteger(value: unknown): value is OddInteger {
  return isInteger(value) && value % 2 !== 0;
}
isOddInteger.expectation = 'be an odd integer';
isOddInteger.jsonSchema = { type: 'integer', not: { multipleOf: 2 } };
