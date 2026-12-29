// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '@openinf/util-core';

/**
 * A value that is a Uint32.
 * @since 3.0.0
 * @category Type Conversion
 */
export type Uint32 = Tagged<number, '__Uint32__'>;

/**
 * Detects whether `value` is classified as a `Uint32`.
 *
 * `-0` passes, since it is equal to `0`. Use `isNegativeZero` to tell them
 * apart.
 * @since 3.0.0
 * @category Type Conversion
 * @param value The value to be identified.
 * @returns `true` if `value` is a uint32; else, `false`.
 * @example
 * ```ts
 * import { isUint32 } from '@openinf/util-number';
 *
 * isUint32(123); // ↪ true
 *
 * isUint32('123'); // ↪ false
 * ```
 */
export function isUint32(value: unknown): value is Uint32 {
  return typeof value === 'number' && value === value >>> 0;
}
isUint32.expectation = 'be a Uint32';
isUint32.jsonSchema = { type: 'integer', minimum: 0, maximum: 4294967295 };
