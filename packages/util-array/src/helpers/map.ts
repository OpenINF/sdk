// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from jQuery

import { isArrayLike } from '../guards/is-array-like';

/**
 * The type of the values under the string keys of an object. Each member of a
 * union is asked for its own keys, since `keyof` a union has only the shared
 * ones.
 */
type ValueOf<T> = T extends unknown
  ? [Exclude<keyof T, symbol>] extends [never]
    ? unknown
    : T[Exclude<keyof T, symbol>]
  : never;

/**
 * Translates the elements of an array-like or object into a new array,
 * flattening any nested arrays produced by `callback` one level deep. A
 * `null` or `undefined` result is left out.
 * @since 3.0.0
 * @category Indexed Collections
 * @param elems The array-like or object to map over.
 * @param callback The function used to translate each element.
 * @param arg An extra argument passed through to `callback`; for internal
 * usage only.
 * @returns The mapped, one-level-flattened array.
 * @example
 * ```ts
 * import { map } from '@openinf/util-array';
 *
 * map([1, 2, 3], (n) => (n === 2 ? null : [n, n])); // ↪ [1, 1, 3, 3]
 * map({ a: 1, b: 2 }, (n, key) => `${key}=${n}`); // ↪ ['a=1', 'b=2']
 * ```
 */
export function map<T, R>(
  elems: ArrayLike<T> | Record<string, T>,
  callback: (elem: T, key: number | string, arg: unknown) => R,
  arg?: unknown
): FlatArray<NonNullable<R>, 0>[];
export function map<
  // A `Map` or a `Set` has no enumerable properties to map over, and an object
  // that has a `length` may be read as an array.
  T extends object & {
    readonly [Symbol.iterator]?: never;
    readonly length?: never;
  },
  R,
>(
  elems: T,
  callback: (elem: ValueOf<T>, key: number | string, arg: unknown) => R,
  arg?: unknown
): FlatArray<NonNullable<R>, 0>[];
export function map<T, R>(
  elems: ArrayLike<T> | Record<string, T>,
  callback: (elem: T, key: number | string, arg: unknown) => R,
  arg?: unknown
): FlatArray<NonNullable<R>, 0>[] {
  const ret: NonNullable<R>[] = [];

  if (isArrayLike(elems)) {
    const length = elems.length;
    for (let i = 0; i < length; i++) {
      // i < length bounds the index but does not make it present: a hole
      // reaches `callback` as `undefined`, as it does in jQuery.
      // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
      const value = callback(elems[i]!, i, arg);
      if (value != null) {
        ret.push(value);
      }
    }
  } else {
    for (const key in elems) {
      // key comes from `for...in` over elems, so it is guaranteed present.
      // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
      const value = callback(elems[key]!, key, arg);
      if (value != null) {
        ret.push(value);
      }
    }
  }

  return ret.flat();
}
