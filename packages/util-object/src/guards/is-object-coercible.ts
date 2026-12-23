// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is already an object, so that `Object(value)`
 * returns `value` itself rather than wrapping it. Functions pass; primitives,
 * `null` and `undefined` do not.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param value The value to check.
 * @returns `true` if `value` is an object; else, `false`.
 * @example
 * ```ts
 * import type { Guard } from '@openinf/util-core';

import { isObjectCoercible } from '@openinf/util-object';
 *
 * isObjectCoercible({}); // ↪ true
 * isObjectCoercible(() => {}); // ↪ true
 * isObjectCoercible('text'); // ↪ false
 * ```
 */
export function isObjectCoercible(value: unknown): value is object {
  return value === Object(value);
}
(isObjectCoercible as Guard).expectation = 'be an object';
