// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from jQuery

/**
 * Filters the elements of an array-like using a callback function.
 * @since 3.0.0
 * @category Indexed Collections
 * @param elems The elements to filter.
 * @param callback The function to test each element with.
 * @param invert If `true`, keeps elements for which `callback` returns
 * falsy instead of truthy.
 * @returns The elements that were kept, in their original order.
 * @example
 * ```ts
 * import { grep } from '@openinf/util-array';
 *
 * grep([1, 2, 3, 4], (n) => n % 2 === 0); // ↪ [2, 4]
 * grep([1, 2, 3, 4], (n) => n % 2 === 0, true); // ↪ [1, 3]
 * ```
 */
export function grep<T>(
  elems: ArrayLike<T>,
  callback: (elem: T, index: number) => boolean,
  invert = false
): T[] {
  const matches: T[] = [];
  const shouldMatchTruthy = !invert;
  const length = elems.length;

  for (let i = 0; i < length; i++) {
    // i < length bounds the index but does not make it present: a hole
    // reaches `callback` as `undefined`, as it does in jQuery.
    // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
    const isCallbackFalsy = !callback(elems[i]!, i);
    if (isCallbackFalsy !== shouldMatchTruthy) {
      // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
      matches.push(elems[i]!);
    }
  }

  return matches;
}
