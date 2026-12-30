// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard, Tagged, Validator } from '../types';
import type { Primitive } from './is-primitive';

/** Whether a type has more than one member. */
type IsUnion<T, TAll = T> = T extends unknown
  ? [TAll] extends [T]
    ? false
    : true
  : never;

/** Whether a type is that of a single value. */
type IsSingle<T> =
  IsUnion<T> extends false
    ? [T] extends [PropertyKey]
      ? // Only a key that the compiler knows is one the record has to have.
        {} extends Record<T, 1>
        ? false
        : true
      : // A tagged `bigint` is no key either, but the text of it shows which.
        {} extends Record<`${T & (bigint | boolean | null | undefined)}`, 1>
        ? false
        : true
    : false;

/** Whether the compiler knows each value of a list. */
type IsKnown<T extends readonly unknown[]> =
  IsUnion<T> extends true
    ? false
    : T extends readonly []
      ? true
      : T extends readonly [infer TFirst, ...infer TRest]
        ? IsSingle<TFirst> extends true
          ? IsKnown<TRest>
          : false
        : false;

/**
 * The guard that {@link isOneOf} makes. Where the compiler knows every value,
 * it narrows to them. Where it only knows their type, such as `string[]`, the
 * guard also refuses values of that type, so it narrows to a tagged type and
 * leaves the type of what it refuses alone. A tag cannot go on `null` and
 * `undefined`; a list that may hold them makes a check that does not narrow.
 *
 * All such guards share the one tag, since the compiler can't tell their lists
 * apart. Once a value has passed one of them, don't go by its type where
 * another refuses it.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @template T The type of the list of values.
 */
export type OneOfGuard<T extends readonly unknown[]> =
  IsKnown<T> extends true
    ? Guard<T[number]>
    : [Extract<T[number], null | undefined>] extends [never]
      ? Guard<Tagged<T[number], '__OneOf__'>>
      : Validator;

// What JSON calls the type of a value, if it can hold it.
function jsonTypeOf(value: Primitive): string | undefined {
  if (value === null) return 'null';
  return typeof value === 'string' ||
    typeof value === 'boolean' ||
    Number.isFinite(value)
    ? typeof value
    : undefined;
}

/**
 * Creates a guard that tests if a value is one of a fixed set, such as the names
 * a setting can have. For the values of an `enum`, pass `...Object.values(E)`.
 *
 * Values are compared as `Array.prototype.includes` does, so `NaN` is found and
 * `0` and `-0` are the same.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param values The values to accept.
 * @returns The guard.
 * @example
 * ```ts
 * import { isOneOf } from '@openinf/util-core';
 *
 * const isTheme = isOneOf('light', 'dark');
 *
 * isTheme('dark'); // ↪ true
 *
 * isTheme('blue'); // ↪ false
 * ```
 */
export function isOneOf<const T extends readonly Primitive[]>(
  ...values: T
): OneOfGuard<T>;
export function isOneOf(...values: Primitive[]): Validator {
  const isAmong: Validator = (value) => values.includes(value as Primitive);
  isAmong.expectation = () =>
    `be one of ${values
      .map((value) =>
        typeof value === 'string'
          ? `'${value}'`
          : `${String(value)}${typeof value === 'bigint' ? 'n' : ''}`
      )
      .join(', ')}`;
  // JSON has no `undefined`, so there is nothing to say about it.
  const members = [...new Set(values)].filter((value) => value !== undefined);
  const [type, ...others] = new Set(members.map(jsonTypeOf));
  if (members.every((value) => jsonTypeOf(value) !== undefined)) {
    isAmong.jsonSchema =
      members.length === 0
        ? { not: {} }
        : { ...(others.length === 0 && { type }), enum: members };
  }
  return isAmong;
}
