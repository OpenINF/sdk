// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * Detects whether `value` is [truthy](https://mdn.io/Glossary/Truthy): whether
 * an `if` would take it as true. What cannot be is left out of the type.
 *
 * Where this is `false`, do not go by the type: an empty string and a zero are
 * refused, and TypeScript takes all of `string` and `number` out there.
 * @since 3.0.0
 * @category Type Conversion
 * @param value The value to identify.
 * @returns `true` if `value` is truthy; else, `false`.
 * @example
 * ```ts
 * import { isTruthy } from '@openinf/util';
 *
 * const names = ['ada', '', null].filter(isTruthy);
 *
 * names; // ↪ ['ada']
 *
 * isTruthy([]); // ↪ true
 * ```
 */
export function isTruthy<T>(
  value: T
): value is Exclude<T, false | 0 | 0n | '' | null | undefined> {
  return Boolean(value);
}
isTruthy.expectation = 'be a truthy value';
isTruthy.jsonSchema = { not: { enum: [null, false, 0, ''] } };
