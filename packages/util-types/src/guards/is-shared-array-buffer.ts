// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import {
  _globals,
  _slotCheck,
  isObjectLike,
  type Guard,
} from '@openinf/util-core';

const hasSlot = _slotCheck(
  _globals['SharedArrayBuffer'],
  'byteLength',
  'get',
  'isSharedArrayBuffer'
);

/**
 * Detects whether `value` is classified as a
 * [`SharedArrayBuffer`](https://mdn.io/Global_Objects/SharedArrayBuffer).
 * @since 2.0.0
 * @category Structured Data
 * @param value The value to identify.
 * @returns `true` if `value` is a `SharedArrayBuffer`; else, `false`.
 * @example
 * ```ts
 * import { isSharedArrayBuffer } from '@openinf/util-types';
 *
 * isSharedArrayBuffer(new SharedArrayBuffer(16)); // ↪ true
 *
 * isSharedArrayBuffer(new ArrayBuffer(16)); // ↪ false
 *
 * isSharedArrayBuffer([]); // ↪ false
 * ```
 */
export function isSharedArrayBuffer(
  value: unknown
): value is SharedArrayBuffer {
  return isObjectLike(value) && hasSlot(value);
}
(isSharedArrayBuffer as Guard).expectation = 'be a SharedArrayBuffer object';
