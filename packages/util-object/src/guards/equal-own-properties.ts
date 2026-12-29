// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _equateValues } from '../_internal/_equate-values';
import type { _StringKeyed, _ValueOf } from '../_internal/_string-keyed';
import { hasOwn } from './has-own';

/**
 * Performs a shallow equality comparison of the contents of two map-likes.
 * @since 3.0.0
 * @category Fundamental Objects
 * @param left A map-like whose properties should be compared.
 * @param right A map-like whose properties should be compared.
 * @param equalityComparer A comparer function. Defaults to strict equality.
 * @returns `true` if the two map-likes are shallowly equal; else, `false`.
 * @example
 * ```ts
 * import { equalOwnProperties } from '@openinf/util-object';
 *
 * equalOwnProperties({ a: 1, b: 2 }, { b: 2, a: 1 }); // ↪ true
 * equalOwnProperties({ a: 1 }, { a: 1, b: 2 }); // ↪ false
 * equalOwnProperties({ a: 'x' }, { a: 'X' }, (l, r) => l.toLowerCase() === r.toLowerCase()); // ↪ true
 * ```
 */
export function equalOwnProperties<T>(
  left: Record<string, T> | undefined,
  right: Record<string, T> | undefined,
  equalityComparer?: (a: T, b: T) => boolean
): boolean;
export function equalOwnProperties<T extends _StringKeyed>(
  left: T | undefined,
  right: T | undefined,
  equalityComparer?: (a: _ValueOf<T>, b: _ValueOf<T>) => boolean
): boolean;
export function equalOwnProperties<T>(
  left: Record<string, T> | undefined,
  right: Record<string, T> | undefined,
  equalityComparer: (a: T, b: T) => boolean = _equateValues
): boolean {
  if (left === right) return true;
  if (!left || !right) return false;
  for (const key in left) {
    if (hasOwn(left, key)) {
      if (!hasOwn(right, key)) return false;
      // hasOwn checks above guarantee left[key] and right[key] are present.
      // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
      if (!equalityComparer(left[key]!, right[key]!)) return false;
    }
  }

  for (const key in right) {
    if (hasOwn(right, key)) {
      if (!hasOwn(left, key)) return false;
    }
  }

  return true;
}
