// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _typedArrayName, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as a
 * [`Uint32Array`](https://mdn.io/Global_Objects/Uint32Array).
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `Uint32Array`; else, `false`.
 * @example
 * ```ts
 * import { isUint32Array } from '@openinf/util-array';
 *
 * isUint32Array(new Uint32Array()); // ↪ true
 *
 * isUint32Array([]); // ↪ false
 * ```
 */
export function isUint32Array(value: unknown): value is Uint32Array {
  return isObjectLike(value) && _typedArrayName(value) === 'Uint32Array';
}
(isUint32Array as Guard).expectation = 'be a Uint32Array object';
