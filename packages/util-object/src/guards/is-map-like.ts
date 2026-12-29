// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { isObjectLike } from '@openinf/util-core';

/**
 * Detects whether `value` is map-like, i.e. a non-array object whose
 * properties can be indexed by string.
 * @since 3.0.0
 * @category Fundamental Objects
 * @param value The value to identify.
 * @returns `true` if `value` is map-like; else, `false`.
 * @example
 * ```ts
 * import { isMapLike } from '@openinf/util-object';
 *
 * isMapLike({ a: 1 }); // ↪ true
 *
 * isMapLike([1, 2, 3]); // ↪ false
 * ```
 */
export function isMapLike<T = unknown>(
  value: unknown
): value is Record<string, T> {
  return isObjectLike(value) && !Array.isArray(value);
}
isMapLike.expectation = 'be map-like';
isMapLike.jsonSchema = { type: 'object' };
