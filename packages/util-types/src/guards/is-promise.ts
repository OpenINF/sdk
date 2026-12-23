// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _tagTester, isObjectLike } from '@openinf/util-core';

import type { Guard } from '../types';

/**
 * Detects whether `value` is classified as a
 * [`Promise`](https://mdn.io/Global_Objects/Promise).
 * This is a tag-and-shape heuristic, not an internal-brand guarantee. It
 * avoids calling ordinary getters, but a carefully constructed object or
 * proxy can produce false positives, and a genuine one given another
 * `Symbol.toStringTag` is refused. Do not use it as a security boundary.
 * @since 2.0.0
 * @category Control Abstraction Objects
 * @param value The value to identify.
 * @returns `true` if `value` is a `Promise`; else, `false`.
 * @example
 * ```ts
 * import { isPromise } from '@openinf/util-types';
 *
 * isPromise({ then: function() {} }); // ↪ false
 *
 * isPromise(Promise.resolve(100)); // ↪ true
 *
 * isPromise(100); // ↪ false
 * ```
 */
export function isPromise(value: unknown): value is Promise<unknown> {
  return isObjectLike(value) && _tagTester('Promise')(value);
}
(isPromise as Guard).expectation = 'be a promise object';
