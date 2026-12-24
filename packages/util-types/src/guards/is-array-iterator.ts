// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Missing from Node.js

import { isObjectLike, type Guard } from '@openinf/util-core';

import { _methodCheck } from '../_internal/_method-check';

const matches = _methodCheck('Array Iterator', ['next', Symbol.iterator]);

/**
 * Detects whether `value` is classified as an
 * [`Array Iterator`](https://mdn.io/Global_Objects/Array/@@iterator), what `[].values()` and a `for...of` over an array produce, section 23.1.5 of the specification.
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
 * @returns `true` if `value` is an `Array Iterator`; else, `false`.
 * @example
 * ```ts
 * import { isArrayIterator } from '@openinf/util-types';
 *
 * isArrayIterator([1, 2].values()); // ↪ true
 *
 * isArrayIterator([1, 2]); // ↪ false
 * ```
 */
export function isArrayIterator(value: unknown): boolean {
  return isObjectLike(value) && matches(value);
}
(isArrayIterator as Guard).expectation = 'be an Array Iterator object';
