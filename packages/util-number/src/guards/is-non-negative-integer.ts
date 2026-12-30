// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '@openinf/util-core';

import { isInteger } from './is-integer';

/**
 * An integer that is zero or greater.
 * @since 3.0.0
 * @category Numbers and Dates
 */
export type NonNegativeInteger = Tagged<number, '__NonNegativeInteger__'>;

/**
 * Detects whether `value` is an integer that is zero or greater.
 * @since 3.0.0
 * @category Numbers and Dates
 * @param value The value to identify.
 * @returns `true` if `value` is a non-negative integer; else, `false`.
 * @example
 * ```ts
 * import { isNonNegativeInteger } from '@openinf/util-number';
 *
 * isNonNegativeInteger(0); // ↪ true
 *
 * isNonNegativeInteger(1.5); // ↪ false
 *
 * isNonNegativeInteger(-1); // ↪ false
 * ```
 */
export function isNonNegativeInteger(
  value: unknown
): value is NonNegativeInteger {
  return isInteger(value) && value >= 0;
}
isNonNegativeInteger.expectation = 'be a non-negative integer';
isNonNegativeInteger.jsonSchema = { type: 'integer', minimum: 0 };
