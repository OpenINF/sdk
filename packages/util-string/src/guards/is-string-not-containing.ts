// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield.

import type { Guard, Tagged } from '@openinf/util-core';

import { _containing } from '../_internal/_containing';
import { isWellFormedString } from './is-well-formed-string';

/**
 * A string that does not contain `S`.
 * @since 3.0.0
 * @category Text Processing
 * @template S The substring.
 */
export type StringNotContaining<S extends string> = string extends S
  ? Tagged<string, '__StringNotContaining__'>
  : // One brand per substring, so that a union says "one of these", not "all".
    S extends string
    ? Tagged<string, `__StringNotContaining:${S}__`>
    : never;

/**
 * Creates a guard that tests if a string value does not contain `substring`.
 *
 * A failed check can still be a string, so the guard refines to
 * {@link StringNotContaining} rather than excluding all strings.
 * @since 3.0.0
 * @category Text Processing
 * @param substring The substring to search for.
 * @returns The guard.
 * @example
 * ```ts
 * import { isStringNotContaining } from '@openinf/util-string';
 *
 * const isStringNotContainingFoo = isStringNotContaining('foo');
 *
 * isStringNotContainingFoo('barbaz'); // ↪ true
 *
 * isStringNotContainingFoo('foobar'); // ↪ false
 * ```
 */
export function isStringNotContaining<const S extends string>(
  substring: S
): Guard<StringNotContaining<S>> {
  const guard: Guard<StringNotContaining<S>> = (
    value: unknown
  ): value is StringNotContaining<S> =>
    typeof value === 'string' && !value.includes(substring);
  guard.expectation = () => `not contain '${substring}'`;
  guard.jsonSchema = () => ({
    type: 'string',
    // A pattern cannot find half of a character.
    ...(isWellFormedString(substring) && {
      not: { pattern: _containing(substring) },
    }),
  });
  return guard;
}
