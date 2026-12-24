// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _slotCheck, isObjectLike, type Guard } from '@openinf/util-core';

const hasSlot = _slotCheck(String, 'valueOf', 'value', 'isStringObject');

/**
 * Detects whether `value` is classified as a
 * [`String`](https://mdn.io/Global_Objects/String) boxed primitive object.
 * @since 3.0.0
 * @category Text Processing
 * @param value The value to identify.
 * @returns `true` if `value` is a `String` object; else, `false`.
 * @example
 * ```ts
 * import { isStringObject } from '@openinf/util-string';
 *
 * isStringObject(new String('Foo')); // ↪ true
 *
 * isStringObject('Foo'); // ↪ false
 * ```
 */
// oxlint-disable-next-line typescript/no-wrapper-object-types -- the wrapper object is what this detects.
export function isStringObject(value: unknown): value is object & String {
  return isObjectLike(value) && hasSlot(value);
}
(isStringObject as Guard).expectation = 'be a String object';
