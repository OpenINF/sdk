// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield

import type { Tagged } from '@openinf/util-core';

import { isInteger } from './is-integer';

/**
 * An integer that is positive.
 * @since 3.0.0
 * @category Numbers and Dates
 */
export type PositiveInteger = Tagged<number, '__PositiveInteger__'>;

/**
 * Detects whether `value` is an integer greater than zero.
 * @since 3.0.0
 * @category Numbers and Dates
 * @param value The value to identify.
 * @returns `true` if `value` is a positive integer; else, `false`.
 * @example
 * ```ts
 * import { isPositiveInteger } from '@openinf/util-number';
 *
 * isPositiveInteger(1); // ↪ true
 *
 * isPositiveInteger(1.5); // ↪ false
 *
 * isPositiveInteger(-1); // ↪ false
 * ```
 */
export function isPositiveInteger(value: unknown): value is PositiveInteger {
  return isInteger(value) && value > 0;
}
isPositiveInteger.expectation = 'be a positive integer';
isPositiveInteger.jsonSchema = { type: 'integer', minimum: 1 };
