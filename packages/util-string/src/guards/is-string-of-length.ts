// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard, Tagged } from '@openinf/util-core';

/**
 * A string of a length given to {@link isStringOfLength}.
 * @since 3.2.0
 * @category Text Processing
 */
export type StringOfLength = Tagged<string, '__StringOfLength__'>;

function countCharacters(text: string): number {
  let count = 0;
  for (const _ of text) count += 1;
  return count;
}

function describe(min: number, max: number): string {
  if (max === Infinity) {
    if (min === 0) return 'be a string';
    return `be a string of at least ${min} ${min === 1 ? 'character' : 'characters'}`;
  }
  const unit = max === 1 ? 'character' : 'characters';
  if (min === max) return `be a string of exactly ${max} ${unit}`;
  if (min === 0) return `be a string of at most ${max} ${unit}`;
  return `be a string of ${min} to ${max} ${unit}`;
}

/**
 * Creates a guard that tests if a value is a string of at least `min` and at
 * most `max` characters.
 *
 * A character such as 😀 counts as one, as it does in JSON Schema, although it
 * adds two to the `length` of a string. Some that look like one are several, such
 * as a flag or a letter with a separate accent.
 *
 * A failed check can still be a string, so the guard refines to
 * {@link StringOfLength} rather than excluding all strings. The type is the same
 * for all limits. Where a value has to be told from one within others, name a
 * type of your own: `isStringOfLength<Title>(1, 80)`.
 * @since 3.2.0
 * @category Text Processing
 * @template T The type a string of such a length is refined to.
 * @param min The smallest number of characters to accept.
 * @param max The largest number to accept. Without it, there is no such limit.
 * @returns The guard.
 * @throws {RangeError} When no string can have such a length.
 * @see isNonEmptyString
 * @example
 * ```ts
 * import { isStringOfLength } from '@openinf/util-string';
 *
 * const isUserName = isStringOfLength(3, 20);
 *
 * isUserName('ada'); // ↪ true
 *
 * isUserName('al'); // ↪ false
 *
 * isUserName(['a', 'd', 'a']); // ↪ false
 * ```
 */
export function isStringOfLength<T extends string = StringOfLength>(
  min: number,
  max: number = Infinity
): Guard<T> {
  const areCounts =
    Number.isInteger(min) && (Number.isInteger(max) || max === Infinity);
  if (!areCounts || min < 0 || min > max) {
    throw new RangeError(
      `Expected limits to be numbers of characters, the smaller one first, but got ${min} and ${max}`
    );
  }
  const guard: Guard<T> = (value: unknown): value is T => {
    // A character adds one or two to the length, which can settle it without
    // counting. A long text would take a while.
    if (typeof value !== 'string' || value.length < min) return false;
    if (value.length <= max && value.length >= min * 2) return true;
    if (value.length > max * 2) return false;
    const count = countCharacters(value);
    return count >= min && count <= max;
  };
  guard.expectation = describe(min, max);
  guard.jsonSchema = {
    type: 'string',
    ...(min > 0 && { minLength: min }),
    ...(max < Infinity && { maxLength: max }),
  };
  return guard;
}
