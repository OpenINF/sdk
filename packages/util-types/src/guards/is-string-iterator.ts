// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Missing from Node.js

import { isObjectLike, type Guard } from '@openinf/util-core';

import { _methodCheck } from '../_internal/_method-check';

const matches = _methodCheck('String Iterator', ['next', Symbol.iterator]);

/**
 * Detects whether `value` is classified as a
 * [`String Iterator`](https://mdn.io/Global_Objects/String/@@iterator), what iterating a string produces, section 22.1.5 of the specification.
 *
 * Like the Map and Set iterator guards, this is a tag-and-shape heuristic
 * rather than an internal-brand guarantee: the language exposes no probe for
 * these, and the only non-mutating alternative would be to call `next`, which
 * advances the iterator. It avoids calling ordinary getters, but a carefully
 * constructed object or proxy can produce a false positive. Do not use it as a
 * security boundary.
 * @since 3.0.0
 * @category Control Abstraction Objects
 * @param value The value to identify.
 * @returns `true` if `value` is a `String Iterator`; else, `false`.
 * @example
 * ```ts
 * import { isStringIterator } from '@openinf/util-types';
 *
 * isStringIterator("ab"[Symbol.iterator]()); // ↪ true
 *
 * isStringIterator([1, 2]); // ↪ false
 * ```
 */
export function isStringIterator(value: unknown): boolean {
  return isObjectLike(value) && matches(value);
}
(isStringIterator as Guard).expectation = 'be a String Iterator object';
