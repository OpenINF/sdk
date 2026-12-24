// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

import { isArrayBuffer } from './is-array-buffer';
import { isSharedArrayBuffer } from './is-shared-array-buffer';

/**
 * Detects whether `value` is classified as one of either
 * [`ArrayBuffer`](https://mdn.io/Global_Objects/ArrayBuffer) or
 * [`SharedArrayBuffer`](https://mdn.io/Global_Objects/SharedArrayBuffer).
 * @since 2.0.0
 * @category Structured Data
 * @param value The value to identify.
 * @returns `true` if `value` is either array buffer; else, `false`.
 * @example
 * ```ts
 * import { isAnyArrayBuffer } from '@openinf/util-types';
 *
 * isAnyArrayBuffer(new ArrayBuffer(16)); // ↪ true
 *
 * isAnyArrayBuffer(new SharedArrayBuffer(16)); // ↪ true
 *
 * isAnyArrayBuffer([]); // ↪ false
 * ```
 */
export function isAnyArrayBuffer(
  value: unknown
): value is ArrayBuffer | SharedArrayBuffer {
  return isArrayBuffer(value) || isSharedArrayBuffer(value);
}
(isAnyArrayBuffer as Guard).expectation =
  'be an ArrayBuffer or SharedArrayBuffer object';
