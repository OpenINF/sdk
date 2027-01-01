// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _expectationOf } from '../_internal/_expectation-of';
import {
  _convert,
  _inside,
  _joiner,
  _parts,
  type Composite,
} from '../_internal/_parts';
import type { Guard } from '../types';

/**
 * Creates a guard that has {@link clean} fill in a value where none was given.
 * The guard itself refuses `undefined`, so after cleaning there is always one.
 * `null` counts as given.
 * @since 3.2.0
 * @experimental
 * @category Testing and Comparison Operations
 * @template T The type of the value.
 * @param guard The guard for the value.
 * @param value The value to fill in. An object that the guard says nothing about
 * the inside of is not copied, so it is shared.
 * @returns The guard.
 * @see optional
 * @example
 * ```ts
 * import { clean, hasInterface, isString, withDefault } from '@openinf/util-core';
 *
 * const isServer = hasInterface<{ host: string }>('Server', {
 *   host: withDefault(isString, 'localhost'),
 * });
 *
 * clean(isServer, {}); // ↪ { value: { host: 'localhost' } }
 *
 * isServer({}); // ↪ false
 * ```
 */
export function withDefault<T>(
  guard: Guard<T>,
  value: NoInfer<Exclude<T, undefined>>
): Guard<Exclude<T, undefined>> {
  const isGiven: Guard<Exclude<T, undefined>> = (
    given: unknown
  ): given is Exclude<T, undefined> => given !== undefined && guard(given);
  isGiven.expectation = () => _expectationOf(guard);
  isGiven.jsonSchema = (of) => of(guard);
  const composite = isGiven as Composite;
  const joiner = (guard as Composite)[_joiner];
  if (joiner !== undefined) composite[_joiner] = joiner;
  composite[_convert] = (given) => (given === undefined ? value : given);
  composite[_inside] = () => ({ all: [guard] });
  composite[_parts] = (given) => [{ validator: guard, value: given }];
  return isGiven;
}
