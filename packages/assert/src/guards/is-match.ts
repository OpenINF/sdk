// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard, Tagged } from '@openinf/util-core';

/**
 * A string that matched the pattern given to {@link isMatch}.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 */
export type MatchingString = Tagged<string, '__MatchingString__'>;

// JSON Schema has no flags, and reads every pattern as if it had `u`.
function withoutFlags({ source, flags }: RegExp): string | undefined {
  const areFlagsNeeded = !/^[dgu]*$/.test(flags);
  if (areFlagsNeeded) return undefined;
  try {
    return new RegExp(source, 'u').source;
  } catch {
    return undefined;
  }
}

/**
 * Creates a guard that tests if a string value matches `pattern`.
 *
 * A failed check can still be a string, so the guard refines to
 * {@link MatchingString} rather than excluding all strings. The compiler cannot
 * read a pattern, so that type is the same for every one. Where a value has to
 * pass two of these guards, or the match means something the type should say,
 * name a type of your own: `isMatch<SemVer>(/^\d+\.\d+\.\d+$/)`.
 *
 * The guard's JSON Schema has the pattern as well, unless a flag such as `i`
 * changes what it means, because JSON Schema has no flags. It reads every pattern
 * as if it had `u`. Add that flag to a pattern with a `.` or a negated class, and
 * both count a character such as 😀 as one.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @template T The type a matching string is refined to.
 * @param pattern The pattern to test against.
 * @returns The guard.
 * @example
 * ```ts
 * import { isMatch } from '@openinf/assert';
 *
 * const isMatchFoo = isMatch(/^foo/);
 *
 * isMatchFoo('foobar'); // ↪ true
 *
 * isMatchFoo('barfoo'); // ↪ false
 * ```
 */
export function isMatch<T extends string = MatchingString>(
  pattern: RegExp
): Guard<T> {
  const matcher = new RegExp(pattern.source, pattern.flags);
  const guard: Guard<T> = (value: unknown): value is T => {
    if (typeof value !== 'string') return false;
    matcher.lastIndex = 0;
    return matcher.test(value);
  };
  guard.expectation = () => `match ${pattern.toString()}`;
  guard.jsonSchema = () => {
    const source = withoutFlags(matcher);
    return { type: 'string', ...(source !== undefined && { pattern: source }) };
  };
  return guard;
}
