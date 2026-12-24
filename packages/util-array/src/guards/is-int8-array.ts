// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _typedArrayName, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as an
 * [`Int8Array`](https://mdn.io/Global_Objects/Int8Array).
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is an `Int8Array`; else, `false`.
 * @example
 * ```ts
 * import { isInt8Array } from '@openinf/util-array';
 *
 * isInt8Array(new Int8Array()); // ↪ true
 *
 * isInt8Array([]); // ↪ false
 * ```
 */
export function isInt8Array(value: unknown): value is Int8Array {
  return isObjectLike(value) && _typedArrayName(value) === 'Int8Array';
}
(isInt8Array as Guard).expectation = 'be an Int8Array object';
