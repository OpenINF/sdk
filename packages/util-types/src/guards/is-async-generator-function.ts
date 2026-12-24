// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Missing from Node.js

import { isObjectLike, type Guard } from '@openinf/util-core';

import { _functionKind } from '../_internal/_function-kind';

const isKind = _functionKind('AsyncGeneratorFunction');

/**
 * Detects whether `value` is classified as an
 * [`AsyncGeneratorFunction`](https://mdn.io/AsyncGeneratorFunction).
 *
 * **Note:** The `AsyncGeneratorFunction` constructor is not globally
 * accessible, but can be obtained from existing instances/declarations.
 * This is a tag-and-shape heuristic, not an internal-brand guarantee. It
 * avoids calling ordinary getters, but a carefully constructed object or
 * proxy can produce false positives, and a genuine one given another
 * `Symbol.toStringTag` is refused. Do not use it as a security boundary.
 * @since 3.0.0
 * @category Control Abstraction Objects
 * @param value The value to identify.
 * @returns `true` if `value` is an `AsyncGeneratorFunction`; else, `false`.
 * @example
 * ```ts
 * import { isAsyncGeneratorFunction } from '@openinf/util-types';
 *
 * isAsyncGeneratorFunction(function foo() {}); // ↪ false
 *
 * isAsyncGeneratorFunction(function* foo() {}); // ↪ false
 *
 * isAsyncGeneratorFunction(async function foo() {}); // ↪ false
 *
 * isAsyncGeneratorFunction(async function* foo() {}); // ↪ true
 * ```
 */
export function isAsyncGeneratorFunction(
  value: unknown
): value is AsyncGeneratorFunction {
  return isObjectLike(value) && isKind(value);
}
(isAsyncGeneratorFunction as Guard).expectation =
  'be an async generator function';
