// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield
// https://github.com/dtjohnson/typeshield/blob/master/src/guards/and.ts

import type { Guard } from '../types';

function expectationOf(guard: Guard): string {
  return typeof guard.expectation === 'function'
    ? guard.expectation()
    : (guard.expectation ?? 'be valid');
}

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
export function and(...guards: Guard[]): Guard {
  const guard: Guard = (value: unknown): value is unknown =>
    guards.every((g) => g(value));
  guard.expectation = () => guards.map(expectationOf).join(' and ');
  return guard;
}
