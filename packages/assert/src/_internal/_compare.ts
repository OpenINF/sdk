// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { isComparable } from '../guards/is-comparable';
import { _compareRelational } from './_compare-relational';

/**
 * Compares two values, with the first one's own `compareTo` method when it has
 * one. Only the sign of the answer means anything, because many `compareTo`
 * methods return a difference.
 * @internal
 * @param value The candidate value.
 * @param expected The value to compare it with.
 * @returns A negative number, zero or a positive number, or `undefined` when
 * they cannot be compared.
 */
export function _compare(
  value: unknown,
  expected: unknown
): number | undefined {
  if (!isComparable(value)) return _compareRelational(value, expected);
  try {
    return value.compareTo(expected);
  } catch {
    // Many `compareTo` methods throw for a value of another type.
    return undefined;
  }
}
