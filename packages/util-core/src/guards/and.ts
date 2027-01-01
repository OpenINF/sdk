// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield
// https://github.com/dtjohnson/typeshield/blob/master/src/guards/and.ts

import { _describeJoined } from '../_internal/_expectation-of';
import { _inside, _parts, type Composite } from '../_internal/_parts';
import type { Guard, Validator } from '../types';

/** Every type in `T` at once. */
type Intersection<T extends readonly unknown[]> = T extends readonly [
  infer First,
  ...infer Rest,
]
  ? First & Intersection<Rest>
  : unknown;

/**
 * Combines guards into a guard that tests if a value satisfies every one of
 * them.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param guards The guards to combine, however many there are.
 * @returns A guard that tests if a value satisfies all of `guards`.
 * @example
 * ```ts
 * import { and, isNumber } from '@openinf/util-core';
 * import { isPositive } from '@openinf/util-number';
 *
 * const isPositiveNumber = and(isNumber, isPositive);
 *
 * isPositiveNumber(1); // ↪ true
 *
 * isPositiveNumber(-1); // ↪ false
 * ```
 */
export function and<T extends readonly unknown[]>(
  ...guards: { [K in keyof T]: Guard<T[K]> }
): Guard<Intersection<T>>;
/**
 * Combines checks, of which at least one does not narrow the type of its
 * argument. Neither does the result, since a value that fails it may still be
 * of the types that the others are for.
 * @param validators The checks to combine, however many there are.
 * @returns A check for all of `validators`.
 */
export function and(...validators: Validator[]): Validator;
export function and(...guards: Validator[]): Validator {
  const guard: Validator = (value: unknown): boolean =>
    guards.every((g) => g(value));
  _describeJoined(guard, guards, 'and');
  guard.jsonSchema = (of) => ({ allOf: guards.map((g) => of(g)) });
  (guard as Composite)[_parts] = (value) =>
    guards.map((validator) => ({ validator, value }));
  (guard as Composite)[_inside] = () => ({ all: guards });
  return guard;
}
