// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is an array with at least one element, so that its
 * first can be read without checking again. A hole counts as an element, and
 * reads as `undefined`.
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a non-empty array; else, `false`.
 * @example
 * ```ts
 * import { isNonEmptyArray } from '@openinf/util-array';
 *
 * isNonEmptyArray([1]); // ↪ true
 *
 * isNonEmptyArray([]); // ↪ false
 *
 * isNonEmptyArray('a'); // ↪ false
 * ```
 */
export function isNonEmptyArray(
  value: unknown
): value is [unknown, ...unknown[]] {
  return Array.isArray(value) && value.length > 0;
}
(isNonEmptyArray as Guard).expectation = 'be a non-empty array';
