// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _typedArrayName, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as a
 * [`Float16Array`](https://mdn.io/Global_Objects/Float16Array), the typed
 * array ES2025 added. Node.js has it from release 24; on an earlier one,
 * nothing is a `Float16Array`, so this returns `false`.
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `Float16Array`; else, `false`.
 * @example
 * ```ts
 * import { isFloat16Array } from '@openinf/util-array';
 *
 * isFloat16Array(new Float16Array()); // ↪ true
 *
 * isFloat16Array([]); // ↪ false
 * ```
 */
export function isFloat16Array(value: unknown): value is Float16Array {
  return isObjectLike(value) && _typedArrayName(value) === 'Float16Array';
}
(isFloat16Array as Guard).expectation = 'be a Float16Array object';
