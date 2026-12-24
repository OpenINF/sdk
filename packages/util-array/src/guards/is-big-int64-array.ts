// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _typedArrayName, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as a
 * [`BigInt64Array`](https://mdn.io/Global_Objects/BigInt64Array).
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `BigInt64Array`; else, `false`.
 * @example
 * ```ts
 * import { isBigInt64Array } from '@openinf/util-array';
 *
 * isBigInt64Array(new BigInt64Array()); // ↪ true
 *
 * isBigInt64Array([]); // ↪ false
 * ```
 */
export function isBigInt64Array(value: unknown): value is BigInt64Array {
  return isObjectLike(value) && _typedArrayName(value) === 'BigInt64Array';
}
(isBigInt64Array as Guard).expectation = 'be a BigInt64Array object';
