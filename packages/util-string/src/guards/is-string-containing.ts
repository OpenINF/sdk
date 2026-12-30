// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield.

import type { Guard, Tagged } from '@openinf/util-core';

import { _containing } from '../_internal/_containing';
import { isWellFormedString } from './is-well-formed-string';

/**
 * A string that contains `S`. When `S` is only known to be a `string`, there is
 * no pattern to write, so the type is a brand instead.
 * @since 3.0.0
 * @category Text Processing
 * @template S The substring.
 */
export type StringContaining<S extends string> = string extends S
  ? Tagged<string, '__StringContaining__'>
  : `${string}${S}${string}`;

/**
 * Creates a guard that tests if a string value contains `substring`.
 *
 * A failed check can still be a string, so the guard refines to
 * {@link StringContaining} rather than excluding all strings.
 * @since 3.0.0
 * @category Text Processing
 * @param substring The substring to search for.
 * @returns The guard.
 * @example
 * ```ts
 * import { isStringContaining } from '@openinf/util-string';
 *
 * const isStringContainingFoo = isStringContaining('foo');
 *
 * isStringContainingFoo('foobar'); // ↪ true
 *
 * isStringContainingFoo('barbaz'); // ↪ false
 * ```
 */
export function isStringContaining<const S extends string>(
  substring: S
): Guard<StringContaining<S>> {
  const guard: Guard<StringContaining<S>> = (
    value: unknown
  ): value is StringContaining<S> =>
    typeof value === 'string' && value.includes(substring);
  guard.expectation = () => `contain '${substring}'`;
  guard.jsonSchema = () => ({
    type: 'string',
    // A pattern cannot find half of a character.
    ...(isWellFormedString(substring) && { pattern: _containing(substring) }),
  });
  return guard;
}
