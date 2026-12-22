// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { AssertionError } from '@openinf/assert';

/**
 * Asserts that `val` is neither `undefined` nor `null`.
 * @since 3.0.0
 * @category Data Types and Values
 * @param val The value to assert is defined.
 * @throws { AssertionError } if `val` is `undefined` or `null`.
 * @example
 * ```ts
 * import { assertIsDefined } from '@openinf/util';
 *
 * const found = [1, 2, 3].find((n) => n > 1);
 * assertIsDefined(found);
 * found.toFixed(1); // ↪ '2.0', with `found` narrowed to `number`
 * ```
 */
export function assertIsDefined<T>(val: T): asserts val is NonNullable<T> {
  if (val === undefined || val === null) {
    throw new AssertionError(
      `Expected 'val' to be defined, but received ${String(val)}`
    );
  }
}
