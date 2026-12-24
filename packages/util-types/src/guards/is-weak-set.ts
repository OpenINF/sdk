// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _slotCheck, type Guard, type Tagged } from '@openinf/util-core';

const hasSlot = _slotCheck(WeakSet, 'has', 'value', 'isWeakSet');

/**
 * Detects whether `value` is classified as a
 * [`WeakSet`](https://mdn.io/Global_Objects/WeakSet).
 * @since 2.0.0
 * @category Keyed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `WeakSet`; else, `false`.
 * @example
 * ```ts
 * import { isWeakSet } from '@openinf/util-types';
 *
 * isWeakSet(new WeakSet()); // ↪ true
 * isWeakSet(new Set()); // ↪ false
 * ```
 */
// The brand tells the types apart: without it, a Set is a WeakSet to the
// compiler, and a failed check would exclude both.
export function isWeakSet(
  value: unknown
): value is Tagged<WeakSet<WeakKey>, '__WeakSet__'> {
  return hasSlot(value);
}
(isWeakSet as Guard).expectation = 'be a WeakSet object';
