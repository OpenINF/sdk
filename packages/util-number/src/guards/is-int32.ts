// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '@openinf/util-core';

/**
 * A value that is an Int32.
 * @since 3.0.0
 * @category Type Conversion
 */
export type Int32 = Tagged<number, '__Int32__'>;

/**
 * Detects whether `value` is classified as an `Int32`.
 *
 * `-0` passes, since it is equal to `0`. Use `isNegativeZero` to tell them
 * apart.
 * @since 3.0.0
 * @category Type Conversion
 * @param value The value to be identified.
 * @returns `true` if `value` is an int32; else, `false`.
 * @example
 * ```ts
 * import { isInt32 } from '@openinf/util-number';
 *
 * isInt32(123); // ↪ true
 *
 * isInt32('123'); // ↪ false
 * ```
 */
export function isInt32(value: unknown): value is Int32 {
  return typeof value === 'number' && value === (value | 0);
}
isInt32.expectation = 'be an Int32';
isInt32.jsonSchema = {
  type: 'integer',
  minimum: -2147483648,
  maximum: 2147483647,
};
