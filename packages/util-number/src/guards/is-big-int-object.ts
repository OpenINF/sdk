// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _slotCheck, isObjectLike, type Guard } from '@openinf/util-core';

const hasSlot = _slotCheck(BigInt, 'valueOf', 'value', 'isBigIntObject');

/**
 * Detects whether `value` is classified as a
 * [`BigInt`](https://mdn.io/Global_Objects/BigInt) boxed primitive object.
 * @since 3.0.0
 * @category Numbers and Dates
 * @param value The value to identify.
 * @returns `true` if `value` is a `BigInt` object; else, `false`.
 * @example
 * ```ts
 * import { isBigIntObject } from '@openinf/util-number';
 *
 * isBigIntObject(1n); // ↪ false
 *
 * isBigIntObject(Object(1n)); // ↪ true
 * ```
 */
// oxlint-disable-next-line typescript/no-wrapper-object-types -- the wrapper object is what this detects.
export function isBigIntObject(value: unknown): value is object & BigInt {
  return isObjectLike(value) && hasSlot(value);
}
(isBigIntObject as Guard).expectation = 'be a BigInt object';
