// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { isObjectLike, type Guard } from '@openinf/util-core';

import { _functionKind } from '../_internal/_function-kind';

const isKind = _functionKind('AsyncFunction');

/**
 * Detects whether `value` is classified as an
 * [`AsyncFunction`](https://mdn.io/Global_Objects/AsyncFunction).
 *
 * **Note:** The `AsyncFunction` constructor is not globally accessible, but can
 * be obtained from existing instances/declarations.
 * This is a tag-and-shape heuristic, not an internal-brand guarantee. It
 * avoids calling ordinary getters, but a carefully constructed object or
 * proxy can produce false positives, and a genuine one given another
 * `Symbol.toStringTag` is refused. Do not use it as a security boundary.
 * @since 2.0.0
 * @category Control Abstraction Objects
 * @param value The value to identify.
 * @returns `true` if `value` is an `AsyncFunction`; else, `false`.
 * @example
 * ```ts
 * import { isAsyncFunction } from '@openinf/util-types';
 *
 * isAsyncFunction(async function foo() {}); // ↪ true
 *
 * isAsyncFunction(function foo() {}); // ↪ false
 * ```
 */
export function isAsyncFunction(value: unknown): boolean {
  return isObjectLike(value) && isKind(value);
}
(isAsyncFunction as Guard).expectation = 'be an async function';
