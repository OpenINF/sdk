// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield
// https://github.com/dtjohnson/typeshield/blob/master/src/guards/or.ts

import { _describeJoined } from '../_internal/_expectation-of';
import { _inside, type Composite } from '../_internal/_parts';
import type { Guard, Validator } from '../types';

/**
 * Combines guards into a guard that tests if a value satisfies at least one
 * of them.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param guards The guards to combine, however many there are.
 * @returns A guard that tests if a value satisfies any of `guards`.
 * @example
 * ```ts
 * import { or, isNull, isUndefined } from '@openinf/util-core';
 *
 * const isNullish = or(isNull, isUndefined);
 *
 * isNullish(null); // ↪ true
 *
 * isNullish(0); // ↪ false
 * ```
 */
export function or<T extends readonly unknown[]>(
  ...guards: { [K in keyof T]: Guard<T[K]> }
): Guard<T[number]>;
/**
 * Combines checks, of which at least one does not narrow the type of its
 * argument. Neither does the result, since a value that fails it may still be
 * of the types that the others are for.
 * @param validators The checks to combine, however many there are.
 * @returns A check for any of `validators`.
 */
export function or(...validators: Validator[]): Validator;
export function or(...guards: Validator[]): Validator {
  const guard: Validator = (value: unknown): boolean =>
    guards.some((g) => g(value));
  _describeJoined(guard, guards, 'or');
  guard.jsonSchema = (of) => ({ anyOf: guards.map((g) => of(g)) });
  (guard as Composite)[_inside] = () => ({ any: guards });
  return guard;
}
