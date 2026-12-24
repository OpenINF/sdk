// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _slotCheck, isObjectLike, type Guard } from '@openinf/util-core';

const hasSlot = _slotCheck(Boolean, 'valueOf', 'value', 'isBooleanObject');

/**
 * Detects whether `value` is classified as a
 * [`Boolean`](https://mdn.io/Global_Objects/Boolean) boxed primitive object.
 * @since 3.0.0
 * @category Fundamental Objects
 * @param value The value to be identified.
 * @returns `true` if `value` is a `Boolean` object; else, `false`.
 * @example
 * ```ts
 * import { isBooleanObject } from '@openinf/util-object';
 *
 * isBooleanObject(new Boolean(false)); // ↪ true
 *
 * isBooleanObject(true); // ↪ false
 *
 * isBooleanObject(Boolean(true)); // ↪ false
 * ```
 */
// oxlint-disable-next-line typescript/no-wrapper-object-types -- the wrapper object is what this detects.
export function isBooleanObject(value: unknown): value is object & Boolean {
  return isObjectLike(value) && hasSlot(value);
}
(isBooleanObject as Guard).expectation = 'be a Boolean object';
