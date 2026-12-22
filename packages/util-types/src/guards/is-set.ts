// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _tagTester, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as a
 * [`Set`](https://mdn.io/Global_Objects/Set).
 * @since 2.0.0
 * @category Keyed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `Set`; else, `false`.
 * @example
 * ```ts
 * import { isSet } from '@openinf/util-types';
 *
 * isSet(new Set([1])); // ↪ true
 * isSet([1]); // ↪ false
 * ```
 */
export function isSet(value: unknown): value is Set<unknown> {
  return isObjectLike(value) && _tagTester('Set')(value);
}
(isSet as Guard).expectation = 'be a Set object';
