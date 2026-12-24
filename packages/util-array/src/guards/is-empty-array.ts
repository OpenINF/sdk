// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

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
(isEmptyArray as Guard).expectation = 'be an empty array';
