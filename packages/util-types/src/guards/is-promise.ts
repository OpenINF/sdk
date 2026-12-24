// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hostCheck, isObjectLike } from '@openinf/util-core';

import { _methodCheck } from '../_internal/_method-check';
import type { Guard } from '../types';

const matches =
  _hostCheck('isPromise') ??
  _methodCheck('Promise', ['then', 'catch', 'finally']);

/**
 * Detects whether `value` is classified as a
 * [`Promise`](https://mdn.io/Global_Objects/Promise).
 * Where the host has `node:util`, this asks it, and the answer is certain.
 * Elsewhere, as in a browser, it is a tag-and-shape heuristic. That avoids
 * calling ordinary getters, but a carefully constructed object or proxy can
 * produce false positives, and a genuine one given another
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
  return isObjectLike(value) && matches(value);
}
(isPromise as Guard).expectation = 'be a promise object';
