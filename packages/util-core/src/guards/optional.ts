// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _partialExpectationOf } from '../_internal/_expectation-of';
import { _joiner, _parts, type Composite } from '../_internal/_parts';
import type { Guard } from '../types';

/**
 * Creates a guard that tests if a value satisfies another one or is
 * `undefined`, as an argument or a property that may be left out does.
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
 */
export function optional<T>(guard: Guard<T>): Guard<T | undefined> {
  const orUndefined: Guard<T | undefined> = (
    value: unknown
  ): value is T | undefined => value === undefined || guard(value);
  orUndefined.expectation = () =>
    `${_partialExpectationOf(guard, 'or')} or be undefined`;
  (orUndefined as Composite)[_joiner] = 'or';
  (orUndefined as Composite)[_parts] = (value) => [{ validator: guard, value }];
  return orUndefined;
}
