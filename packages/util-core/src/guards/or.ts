// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield
// https://github.com/dtjohnson/typeshield/blob/master/src/guards/or.ts

import type { Guard } from '../types';

function expectationOf(guard: Guard): string {
  return typeof guard.expectation === 'function'
    ? guard.expectation()
    : (guard.expectation ?? 'be valid');
}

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
export function or(...guards: Guard[]): Guard {
  const guard: Guard = (value: unknown): value is unknown =>
    guards.some((g) => g(value));
  guard.expectation = () => guards.map(expectationOf).join(' or ');
  return guard;
}
