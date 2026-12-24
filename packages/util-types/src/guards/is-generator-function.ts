// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { isObjectLike, type Guard } from '@openinf/util-core';

import { _functionKind } from '../_internal/_function-kind';

const isKind = _functionKind('GeneratorFunction');

/**
 * Detects whether `value` is classified as a
 * [`GeneratorFunction`](https://mdn.io/Global_Objects/GeneratorFunction).
 *
 * **Note:** The `GeneratorFunction` constructor is not globally accessible, but
 * can be obtained from existing instances/declarations.
 * This is a tag-and-shape heuristic, not an internal-brand guarantee. It
 * avoids calling ordinary getters, but a carefully constructed object or
 * proxy can produce false positives, and a genuine one given another
 * `Symbol.toStringTag` is refused. Do not use it as a security boundary.
 * @since 2.0.0
 * @category Control Abstraction Objects
 * @param value The value to identify.
 * @returns `true` if `value` is a `GeneratorFunction`; else, `false`.
 * @example
 * ```ts
 * import { isGeneratorFunction } from '@openinf/util-types';
 *
 * isGeneratorFunction(function* foo() {}); // ↪ true
 *
 * isGeneratorFunction(function foo() {}); // ↪ false
 * ```
 */
export function isGeneratorFunction(
  value: unknown
): value is GeneratorFunction {
  return isObjectLike(value) && isKind(value);
}
(isGeneratorFunction as Guard).expectation = 'be a generator function';
