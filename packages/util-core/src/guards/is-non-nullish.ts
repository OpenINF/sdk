// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * Detects whether `value` neither evaluates to
 * [`null`](https://mdn.io/Global_Objects/null) nor
 * [`undefined`](https://mdn.io/Global_Objects/undefined).
 * @since 3.0.0
 * @category Data Types and Values
 * @param value The value to identify.
 * @returns `true` if `value` is non-nullish; else, `false`.
 * @example
 * ```ts
 * import { isNonNullish } from '@openinf/util-core';
 *
 * isNonNullish(null); // ↪ false
 *
 * isNonNullish(void 0); // ↪ false
 *
 * isNonNullish(NaN); // ↪ true
 * ```
 */
export function isNonNullish<T = unknown>(value: T): value is NonNullable<T> {
  return value !== null && value !== undefined;
}
isNonNullish.expectation = 'be a non-nullish value';
isNonNullish.jsonSchema = { not: { type: 'null' } };
