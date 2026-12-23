// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _tagTester, isObjectLike } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as a
 * [`Set Iterator`](https://mdn.io/Global_Objects/Set/@@iterator).
 * This is a tag-and-shape heuristic, not an internal-brand guarantee. It
 * avoids calling ordinary getters, but a carefully constructed object or
 * proxy can produce false positives, and a genuine one given another
 * `Symbol.toStringTag` is refused. Do not use it as a security boundary.
 * @since 2.0.0
 * @category Keyed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `Set Iterator`; else, `false`.
 * @example
 * ```ts
 * import { isSetIterator } from '@openinf/util-types';
 *
 * isSetIterator(new Set().values()); // ↪ true
 * isSetIterator([].values()); // ↪ false
 * ```
 */
export function isSetIterator(value: unknown): boolean {
  return isObjectLike(value) && _tagTester('Set Iterator')(value);
}
