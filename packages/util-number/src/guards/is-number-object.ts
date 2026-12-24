// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _slotCheck, isObjectLike, type Guard } from '@openinf/util-core';

const hasSlot = _slotCheck(Number, 'valueOf', 'value', 'isNumberObject');

/**
 * Detects whether `value` is classified as a
 * [`Number`](https://mdn.io/Global_Objects/Number) boxed primitive object.
 * @since 3.0.0
 * @category Numbers and Dates
 * @param value The value to identify.
 * @returns `true` if `value` is a `Number` object; else, `false`.
 * @example
 * ```ts
 * import { isNumberObject } from '@openinf/util-number';
 *
 * isNumberObject(3); // ↪ false
 *
 * isNumberObject(Object(123)); // ↪ true
 * ```
 */
// oxlint-disable-next-line typescript/no-wrapper-object-types -- the wrapper object is what this detects.
export function isNumberObject(value: unknown): value is object & Number {
  return isObjectLike(value) && hasSlot(value);
}
(isNumberObject as Guard).expectation = 'be a Number object';
