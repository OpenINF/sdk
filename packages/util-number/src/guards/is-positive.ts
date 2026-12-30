// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield

import { isNumber } from '@openinf/util-core';
import type { Tagged } from '@openinf/util-core';

/**
 * A number that is positive.
 * @since 3.0.0
 * @category Numbers and Dates
 */
export type Positive = Tagged<number, '__Positive__'>;

/**
 * Detects whether `value` is a
 * [`Number`](https://mdn.io/Global_Objects/Number) greater than zero.
 * @since 3.0.0
 * @category Numbers and Dates
 * @param value The value to identify.
 * @returns `true` if `value` is positive; else, `false`.
 * @example
 * ```ts
 * import { isPositive } from '@openinf/util-number';
 *
 * isPositive(1); // ↪ true
 *
 * isPositive(0); // ↪ false
 *
 * isPositive(-1); // ↪ false
 * ```
 */
export function isPositive(value: unknown): value is Positive {
  return isNumber(value) && value > 0;
}
isPositive.expectation = 'be a positive number';
isPositive.jsonSchema = { type: 'number', exclusiveMinimum: 0 };
