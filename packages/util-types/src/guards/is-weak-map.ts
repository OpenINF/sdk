// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _tagTester, isObjectLike } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as a
 * [`WeakMap`](https://mdn.io/Global_Objects/WeakMap).
 * @since 2.0.0
 * @category Keyed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `WeakMap`; else, `false`.
 * @example
 * ```ts
 * import { isWeakMap } from '@openinf/util-types';
 *
 * isWeakMap(new WeakMap()); // ↪ true
 * isWeakMap(new Map()); // ↪ false
 * ```
 */
export function isWeakMap(value: unknown): boolean {
  return isObjectLike(value) && _tagTester('WeakMap')(value);
}
