// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _isArguments, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is an
 * [`arguments`](https://mdn.io/Reference/Functions/arguments) object.
 * Where the host has `node:util`, this asks it, and the answer is certain.
 * Elsewhere, as in a browser, it is a tag-and-shape heuristic. That avoids
 * calling ordinary getters, but a carefully constructed object or proxy can
 * produce false positives, and a genuine one given another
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
  return isObjectLike(value) && _isArguments(value);
}
(isArgumentsObject as Guard).expectation = 'be an arguments object';
