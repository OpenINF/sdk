// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _tagTester } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as a
 * [`WeakSet`](https://mdn.io/Global_Objects/WeakSet).
 * @since 2.0.0
 * @category Keyed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `WeakSet`; else, `false`.
 * @example
 * ```ts
 * import { isWeakSet } from '@openinf/util-types';
 *
 * isWeakSet(new WeakSet()); // ↪ true
 * isWeakSet(new Set()); // ↪ false
 * ```
 */
export function isWeakSet(value: unknown): boolean {
  return _tagTester('WeakSet')(value);
}
