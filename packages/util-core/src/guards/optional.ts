// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _partialExpectationOf } from '../_internal/_expectation-of';
import { _inside, _joiner, _parts, type Composite } from '../_internal/_parts';
import type { Guard, JsonSchema, OptionalGuard, Validator } from '../types';

/**
 * Creates a guard that tests if a value satisfies another one or is
 * `undefined`. As the guard of a property, it also lets the object leave the
 * property out.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param guard The guard for the value when there is one.
 * @returns A guard that also passes `undefined`.
 * @example
 * ```ts
 * import { isNumber, optional } from '@openinf/util-core';
 *
 * const isOptionalNumber = optional(isNumber);
 *
 * isOptionalNumber(1); // ↪ true
 *
 * isOptionalNumber(undefined); // ↪ true
 *
 * isOptionalNumber(null); // ↪ false
 * ```
 * @example
 * Letting an object leave a property out:
 * ```ts
 * import { hasInterface, isString, optional } from '@openinf/util-core';
 *
 * interface User {
 *   name: string;
 *   nickname?: string | undefined;
 * }
 *
 * const isUser = hasInterface<User>('User', {
 *   name: isString,
 *   nickname: optional(isString),
 * });
 *
 * isUser({ name: 'Ada' }); // ↪ true
 * ```
 */
export function optional<T>(guard: Guard<T>): OptionalGuard<T> {
  const orUndefined = (value: unknown): value is T | undefined =>
    value === undefined || guard(value);
  // A property with a name, unlike the two symbols below, because the CommonJS
  // and the ESM build each have symbols of their own, and a guard from one may
  // be given to the other.
  orUndefined.isOptional = true as const;
  orUndefined.expectation = () =>
    `${_partialExpectationOf(guard, 'or')} or be undefined`;
  // JSON has no `undefined`, so what is left is what the other guard accepts.
  orUndefined.jsonSchema = (of: (validator: Validator) => JsonSchema) =>
    of(guard);
  (orUndefined as Composite)[_joiner] = 'or';
  (orUndefined as Composite)[_parts] = (value) => [{ validator: guard, value }];
  (orUndefined as Composite)[_inside] = () => ({ all: [guard] });
  return orUndefined;
}
