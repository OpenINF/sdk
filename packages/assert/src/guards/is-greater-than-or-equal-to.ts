// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Validator } from '@openinf/util-core';

import { _compare } from '../_internal/_compare';
import { _stringifyValue } from '../_internal/_stringify-value';

/**
 * Creates a validator that tests if a value is greater than or equal to
 * `expected`. If the value implements {@link @openinf/util!Comparable | Comparable}, its `compareTo`
 * method is used; otherwise, strings, numbers, or bigints of the same type are
 * compared. A `compareTo` that throws answers `false`.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param expected The value to compare against.
 * @returns The validator.
 * @example
 * ```ts
 * import { isGreaterThanOrEqualTo } from '@openinf/assert';
 *
 * const isAtLeastOne = isGreaterThanOrEqualTo(1);
 *
 * isAtLeastOne(1); // ↪ true
 *
 * isAtLeastOne(0); // ↪ false
 * ```
 */
export function isGreaterThanOrEqualTo(expected: unknown): Validator {
  const validator: Validator = (value: unknown): boolean => {
    const result = _compare(value, expected);
    return typeof result === 'number' && result >= 0;
  };
  validator.expectation = () =>
    `be greater than or equal to ${_stringifyValue(expected)}`;
  return validator;
}
