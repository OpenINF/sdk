// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _typedArrayName, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as an
 * [`Int32Array`](https://mdn.io/Global_Objects/Int32Array).
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is an `Int32Array`; else, `false`.
 * @example
 * ```ts
 * import { isInt32Array } from '@openinf/util-array';
 *
 * isInt32Array(new Int32Array()); // ↪ true
 *
 * isInt32Array([]); // ↪ false
 * ```
 */
export function isInt32Array(value: unknown): value is Int32Array {
  return isObjectLike(value) && _typedArrayName(value) === 'Int32Array';
}
(isInt32Array as Guard).expectation = 'be an Int32Array object';
