// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from jQuery

/**
 * Appends the elements of `second` to `first`, in place.
 * @since 3.0.0
 * @category Indexed Collections
 * @param first The array to append to.
 * @param second The array whose elements are appended.
 * @returns `first`.
 * @example
 * ```ts
 * import { merge } from '@openinf/util-array';
 *
 * const first = [1, 2];
 * merge(first, [3, 4]);
 *
 * first; // ↪ [1, 2, 3, 4]
 * ```
 */
export function merge(first: unknown[], second: readonly unknown[]): unknown[] {
  const len = +second.length;
  let j = 0,
    i = first.length;

  for (; j < len; j++) {
    first[i++] = second[j];
  }

  first.length = i;

  return first;
}
