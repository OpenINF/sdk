// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _tagTester, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is likely an
 * [`arguments`](https://mdn.io/Reference/Functions/arguments) object.
 * This is a tag-and-shape heuristic, not an internal-brand guarantee. It
 * avoids calling ordinary getters, but a carefully constructed object or
 * proxy can produce false positives, and a genuine one given another
 * `Symbol.toStringTag` is refused. Do not use it as a security boundary.
 * @since 3.0.0
 * @category Exotic Objects
 * @param value The value to identify.
 * @returns `true` if `value` is an `arguments` object; else, `false`.
 * @example
 * ```ts
 * import { isArgumentsObject } from '@openinf/util-object';
 *
 * const args = (function () {
 *   return arguments;
 * })();
 *
 * isArgumentsObject(args); // ↪ true
 *
 * isArgumentsObject([1, 2, 3]); // ↪ false
 * ```
 */
export function isArgumentsObject(value: unknown): value is IArguments {
  return isObjectLike(value) && _tagTester('Arguments')(value);
}
(isArgumentsObject as Guard).expectation = 'be an arguments object';
