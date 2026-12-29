// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '@openinf/util-core';
import { isNumber } from '@openinf/util-core';

/**
 * A number that is zero or greater.
 * @since 3.0.0
 * @category Numbers and Dates
 */
export type NonNegative = Tagged<number, '__NonNegative__'>;

/**
 * Detects whether `value` is a
 * [`Number`](https://mdn.io/Global_Objects/Number) that is zero or greater.
 * @since 3.0.0
 * @category Numbers and Dates
 * @param value The value to identify.
 * @returns `true` if `value` is a non-negative number; else, `false`.
 * @example
 * ```ts
 * import { isNonNegative } from '@openinf/util-number';
 *
 * isNonNegative(0); // ↪ true
 *
 * isNonNegative(1.5); // ↪ true
 *
 * isNonNegative(-1); // ↪ false
 * ```
 */
export function isNonNegative(value: unknown): value is NonNegative {
  return isNumber(value) && value >= 0;
}
isNonNegative.expectation = 'be a non-negative number';
isNonNegative.jsonSchema = { type: 'number', minimum: 0 };
