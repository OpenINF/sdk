// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * Detects whether `value` is an array with no elements.
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is an empty array; else, `false`.
 * @example
 * ```ts
 * import { isEmptyArray } from '@openinf/util-array';
 *
 * isEmptyArray([]); // ↪ true
 *
 * isEmptyArray([1]); // ↪ false
 *
 * isEmptyArray(''); // ↪ false
 * ```
 */
export function isEmptyArray(value: unknown): value is [] {
  return Array.isArray(value) && value.length === 0;
}
isEmptyArray.expectation = 'be an empty array';
isEmptyArray.jsonSchema = { type: 'array', maxItems: 0 };
