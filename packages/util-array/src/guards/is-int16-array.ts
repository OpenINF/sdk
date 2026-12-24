// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _typedArrayName, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as an
 * [`Int16Array`](https://mdn.io/Global_Objects/Int16Array).
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is an `Int16Array`; else, `false`.
 * @example
 * ```ts
 * import { isInt16Array } from '@openinf/util-array';
 *
 * isInt16Array(new Int16Array()); // ↪ true
 *
 * isInt16Array([]); // ↪ false
 * ```
 */
export function isInt16Array(value: unknown): value is Int16Array {
  return isObjectLike(value) && _typedArrayName(value) === 'Int16Array';
}
(isInt16Array as Guard).expectation = 'be an Int16Array object';
