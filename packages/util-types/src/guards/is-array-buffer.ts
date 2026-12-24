// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _slotCheck, isObjectLike, type Guard } from '@openinf/util-core';

const hasSlot = _slotCheck(ArrayBuffer, 'byteLength', 'get', 'isArrayBuffer');

/**
 * Detects whether `value` is classified as an
 * [`ArrayBuffer`](https://mdn.io/Global_Objects/ArrayBuffer).
 * @since 2.0.0
 * @category Structured Data
 * @param value The value to identify.
 * @returns `true` if `value` is an `ArrayBuffer`; else, `false`.
 * @example
 * ```ts
 * import { isArrayBuffer } from '@openinf/util-types';
 *
 * isArrayBuffer(new ArrayBuffer(16)); // ↪ true
 *
 * isArrayBuffer(new SharedArrayBuffer(16)); // ↪ false
 *
 * isArrayBuffer([]); // ↪ false
 * ```
 */
export function isArrayBuffer(value: unknown): value is ArrayBuffer {
  return isObjectLike(value) && hasSlot(value);
}
(isArrayBuffer as Guard).expectation = 'be an ArrayBuffer object';
