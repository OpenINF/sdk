// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeScript

import type { EqualityComparer } from '../types';

/**
 * Compares two values with strict equality (`===`).
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param a The first value.
 * @param b The second value.
 * @returns `true` if `a === b`; else, `false`.
 * @example
 * ```ts
 * import { equateValues } from '@openinf/util-array';
 *
 * equateValues(1, 1); // ↪ true
 * equateValues({}, {}); // ↪ false
 * ```
 */
export function equateValues<T>(a: T, b: T): boolean {
  return a === b;
}

/**
 * Detects whether every element of `array` equals its first element, as
 * `comparer` judges equality.
 * @since 3.0.0
 * @category Indexed Collections
 * @param array The array to inspect.
 * @param comparer Decides whether two elements are equal. Defaults to
 * `equateValues`.
 * @returns `true` if every element equals the first, or if `array` has
 * fewer than two elements; else, `false`.
 * @example
 * ```ts
 * import { isHomogeneousArray } from '@openinf/util-array';
 *
 * isHomogeneousArray([3, 3, 3]); // ↪ true
 * isHomogeneousArray([3, 4]); // ↪ false
 * isHomogeneousArray(['a', 'A'], (x, y) => x.toLowerCase() === y.toLowerCase()); // ↪ true
 * ```
 */
export function isHomogeneousArray<T>(
  array: readonly T[],
  comparer: EqualityComparer<T> = equateValues
): boolean {
  if (array.length < 2) return true;
  // Only the bounds are checked: a hole reads as `undefined`, which the
  // element type does not admit, and is compared like any other element.
  // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
  const first = array[0]!;
  for (let i = 1, length = array.length; i < length; i++) {
    // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
    const target = array[i]!;
    if (!comparer(first, target)) return false;
  }
  return true;
}
