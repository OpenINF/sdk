// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _expectationOf } from '../_internal/_expectation-of';
import { _inside, _parts, type Composite } from '../_internal/_parts';
import type { Guard } from '../types';

/**
 * Creates a guard that tests if a value is an array with as many elements as
 * there are guards, each satisfying the guard in its place.
 * @since 3.0.0
 * @category Indexed Collections
 * @param guards A guard for each element.
 * @returns The guard.
 * @example
 * ```ts
 * import { isNumber, isString, isTupleOf } from '@openinf/util-core';
 *
 * const isEntry = isTupleOf(isString, isNumber);
 *
 * isEntry(['a', 1]); // ↪ true
 *
 * isEntry(['a']); // ↪ false
 *
 * isEntry([1, 'a']); // ↪ false
 * ```
 */
export function isTupleOf<T extends readonly unknown[]>(
  ...guards: { [K in keyof T]: Guard<T[K]> }
): Guard<T>;
export function isTupleOf(...guards: Guard[]): Guard<unknown[]> {
  const isTuple: Guard<unknown[]> = (value: unknown): value is unknown[] =>
    Array.isArray(value) &&
    value.length === guards.length &&
    guards.every((guard, index) => guard(value[index]));
  isTuple.expectation = () =>
    `be an Array of ${guards.length} whose elements are to ${
      guards.map(_expectationOf).join(', then ') || 'be absent'
    }`;
  isTuple.jsonSchema = (of, target) => ({
    type: 'array',
    ...(guards.length > 0 && {
      [target === 'draft-07' ? 'items' : 'prefixItems']: guards.map(of),
    }),
    minItems: guards.length,
    maxItems: guards.length,
  });
  (isTuple as Composite)[_parts] = (value) =>
    Array.isArray(value) && value.length === guards.length
      ? guards.map((validator, key) => ({
          key,
          validator,
          value: value[key] as unknown,
        }))
      : [];
  // A list of another length is wrong as it is, so none of it may be left out.
  (isTuple as Composite)[_inside] = (value) =>
    Array.isArray(value) && value.length === guards.length
      ? { keys: guards.map((guard, key) => [key, guard]) }
      : undefined;
  return isTuple;
}
