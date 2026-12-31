// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _expectationOf } from '../_internal/_expectation-of';
import { _inside, _parts, type Composite } from '../_internal/_parts';
import type { Guard } from '../types';

/**
 * Creates a guard that tests if a value is an array whose every element
 * satisfies another guard. An empty array passes, and a hole is checked as the
 * `undefined` it reads as.
 * @since 3.0.0
 * @category Indexed Collections
 * @param guard The guard for each element.
 * @returns The guard.
 * @example
 * ```ts
 * import { isArrayOf, isString } from '@openinf/util-core';
 *
 * const isStringArray = isArrayOf(isString);
 *
 * isStringArray(['a', 'b']); // ↪ true
 *
 * isStringArray(['a', 1]); // ↪ false
 * ```
 */
export function isArrayOf<T>(guard: Guard<T>): Guard<T[]> {
  const isArrayOfT: Guard<T[]> = (value: unknown): value is T[] => {
    if (!Array.isArray(value)) return false;
    // `every` would pass over the holes.
    // An index, because an array can bring an iterator of its own.
    // oxlint-disable-next-line typescript/prefer-for-of -- see above.
    for (let index = 0; index < value.length; index += 1) {
      if (!guard(value[index])) return false;
    }
    return true;
  };
  isArrayOfT.expectation = () =>
    `be an Array whose every element is to ${_expectationOf(guard)}`;
  isArrayOfT.jsonSchema = (of) => ({ type: 'array', items: of(guard) });
  (isArrayOfT as Composite)[_parts] = function* (value) {
    if (!Array.isArray(value)) return;
    for (let key = 0; key < value.length; key += 1) {
      yield { key, validator: guard, value: value[key] as unknown };
    }
  };
  (isArrayOfT as Composite)[_inside] = (value) =>
    Array.isArray(value)
      ? { keys: Array.from({ length: value.length }, (_, key) => [key, guard]) }
      : undefined;
  return isArrayOfT;
}
