// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import {
  _slotCheck,
  isObjectLike,
  type Guard,
  type Tagged,
} from '@openinf/util-core';

const hasSlot = _slotCheck(WeakMap, 'has', 'value', 'isWeakMap');

/**
 * Detects whether `value` is classified as a
 * [`WeakMap`](https://mdn.io/Global_Objects/WeakMap).
 * @since 2.0.0
 * @category Keyed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `WeakMap`; else, `false`.
 * @example
 * ```ts
 * import { isWeakMap } from '@openinf/util-types';
 *
 * isWeakMap(new WeakMap()); // ↪ true
 * isWeakMap(new Map()); // ↪ false
 * ```
 */
// The brand tells the types apart: without it, a Map is a WeakMap to the
// compiler, and a failed check would exclude both.
export function isWeakMap(
  value: unknown
): value is Tagged<WeakMap<WeakKey, unknown>, '__WeakMap__'> {
  return isObjectLike(value) && hasSlot(value);
}
(isWeakMap as Guard).expectation = 'be a WeakMap object';
