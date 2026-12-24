// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _slotCheck, isObjectLike, type Guard } from '@openinf/util-core';

const hasSlot = _slotCheck(Map, 'has', 'value', 'isMap');

/**
 * Detects whether `value` is classified as a
 * [`Map`](https://mdn.io/Global_Objects/Map).
 * @since 2.0.0
 * @category Keyed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `Map`; else, `false`.
 * @example
 * ```ts
 * import { isMap } from '@openinf/util-types';
 *
 * isMap(new Map()); // ↪ true
 * isMap(new WeakMap()); // ↪ false
 * ```
 */
export function isMap(value: unknown): value is Map<unknown, unknown> {
  return isObjectLike(value) && hasSlot(value);
}
(isMap as Guard).expectation = 'be a Map object';
