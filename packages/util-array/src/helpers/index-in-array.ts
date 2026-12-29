// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { isNullish } from '@openinf/util-core';

/**
 * Finds the index of `elem` in `arr`, searching from index `i`.
 * @since 3.0.0
 * @category Indexed Collections
 * @param elem The element to search for.
 * @param arr The array to search.
 * @param i The index to start searching from.
 * @returns The index of `elem`, or `-1` if it is absent or `arr` is nullish.
 * @example
 * ```ts
 * import { indexInArray } from '@openinf/util-array';
 *
 * indexInArray('b', ['a', 'b', 'c'], 0); // ↪ 1
 * indexInArray('a', ['a', 'b', 'a'], 1); // ↪ 2
 * indexInArray('a', null, 0); // ↪ -1
 * ```
 */
export function indexInArray(
  elem: unknown,
  arr: readonly unknown[] | null | undefined,
  i: number
): number {
  return isNullish(arr) ? -1 : Array.prototype.indexOf.call(arr, elem, i);
}
