// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _typedArrayName, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as a
 * [`Uint8Array`](https://mdn.io/Global_Objects/Uint8Array).
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `Uint8Array`; else, `false`.
 * @example
 * ```ts
 * import { isUint8Array } from '@openinf/util-array';
 *
 * isUint8Array(new Uint8Array()); // ↪ true
 *
 * isUint8Array([]); // ↪ false
 * ```
 */
export function isUint8Array(value: unknown): value is Uint8Array {
  return isObjectLike(value) && _typedArrayName(value) === 'Uint8Array';
}
(isUint8Array as Guard).expectation = 'be a Uint8Array object';
