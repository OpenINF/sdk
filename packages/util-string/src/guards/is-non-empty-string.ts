// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield.

import type { Tagged } from '@openinf/util-core';

/**
 * A string with at least one character.
 * @since 3.0.0
 * @category Text Processing
 */
export type NonEmptyString = Tagged<string, '__NonEmptyString__'>;

/**
 * Detects whether `value` is a string of length greater than `0`.
 *
 * A failed check can still be a string, the empty one, so the guard refines to
 * {@link NonEmptyString} rather than excluding all strings.
 * @since 3.0.0
 * @category Text Processing
 * @param value The value to identify.
 * @returns `true` if `value` is a non-empty string; else, `false`.
 * @example
 * ```ts
 * import { isNonEmptyString } from '@openinf/util-string';
 *
 * isNonEmptyString('foo'); // ↪ true
 *
 * isNonEmptyString(''); // ↪ false
 * ```
 */
export function isNonEmptyString(value: unknown): value is NonEmptyString {
  return typeof value === 'string' && value.length > 0;
}
isNonEmptyString.expectation = 'be a non-empty string';
isNonEmptyString.jsonSchema = { type: 'string', minLength: 1 };
