// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _typedArrayName, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as a
 * [`Float32Array`](https://mdn.io/Global_Objects/Float32Array).
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `Float32Array`; else, `false`.
 * @example
 * ```ts
 * import { isFloat32Array } from '@openinf/util-array';
 *
 * isFloat32Array(new Float32Array()); // ↪ true
 *
 * isFloat32Array([]); // ↪ false
 * ```
 */
export function isFloat32Array(value: unknown): value is Float32Array {
  return isObjectLike(value) && _typedArrayName(value) === 'Float32Array';
}
(isFloat32Array as Guard).expectation = 'be a Float32Array object';
