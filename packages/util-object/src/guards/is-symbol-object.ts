// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _slotCheck, isObjectLike, type Guard } from '@openinf/util-core';

const hasSlot = _slotCheck(Symbol, 'valueOf', 'value', 'isSymbolObject');

/**
 * Detects whether `value` is classified as a
 * [`Symbol`](https://mdn.io/Global_Objects/Symbol) boxed primitive object.
 * @since 3.0.0
 * @category Fundamental Objects
 * @param value The value to be identified.
 * @returns `true` if `value` is a `Symbol` object; else, `false`.
 * @example
 * ```ts
 * import { isSymbolObject } from '@openinf/util-object';
 *
 * isSymbolObject(Symbol.iterator); // ↪ false
 *
 * isSymbolObject(Symbol('foo')); // ↪ false
 *
 * isSymbolObject(Object(Symbol('foo'))); // ↪ true
 * ```
 */
// oxlint-disable-next-line typescript/no-wrapper-object-types -- the wrapper object is what this detects.
export function isSymbolObject(value: unknown): value is object & Symbol {
  return isObjectLike(value) && hasSlot(value);
}
(isSymbolObject as Guard).expectation = 'be a Symbol object';
