// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _typedArrayName, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as a
 * [`BigUint64Array`](https://mdn.io/Global_Objects/BigUint64Array).
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `BigUint64Array`; else, `false`.
 * @example
 * ```ts
 * import { isBigUint64Array } from '@openinf/util-array';
 *
 * isBigUint64Array(new BigUint64Array()); // ↪ true
 *
 * isBigUint64Array([]); // ↪ false
 * ```
 */
export function isBigUint64Array(value: unknown): value is BigUint64Array {
  return isObjectLike(value) && _typedArrayName(value) === 'BigUint64Array';
}
(isBigUint64Array as Guard).expectation = 'be a BigUint64Array object';
