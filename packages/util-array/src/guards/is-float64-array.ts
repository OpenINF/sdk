// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _typedArrayName, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as a
 * [`Float64Array`](https://mdn.io/Global_Objects/Float64Array).
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `Float64Array`; else, `false`.
 * @example
 * ```ts
 * import { isFloat64Array } from '@openinf/util-array';
 *
 * isFloat64Array(new Float64Array()); // ↪ true
 *
 * isFloat64Array([]); // ↪ false
 * ```
 */
export function isFloat64Array(value: unknown): value is Float64Array {
  return isObjectLike(value) && _typedArrayName(value) === 'Float64Array';
}
(isFloat64Array as Guard).expectation = 'be a Float64Array object';
