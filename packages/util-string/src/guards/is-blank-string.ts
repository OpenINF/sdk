// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '@openinf/util-core';

/**
 * A string that is empty or has only whitespace in it.
 * @since 3.0.0
 * @category Text Processing
 */
export type BlankString = Tagged<string, '__BlankString__'>;

/**
 * Detects whether `value` is a string with nothing in it but whitespace, or
 * nothing at all.
 *
 * Whitespace is what `trim` takes away, line breaks and the byte-order mark
 * among it.
 * @since 3.0.0
 * @category Text Processing
 * @param value The value to identify.
 * @returns `true` if `value` is a blank string; else, `false`.
 * @example
 * ```ts
 * import { isBlankString } from '@openinf/util-string';
 *
 * isBlankString(' \n'); // ↪ true
 *
 * isBlankString(''); // ↪ true
 *
 * isBlankString(' a '); // ↪ false
 * ```
 */
export function isBlankString(value: unknown): value is BlankString {
  return typeof value === 'string' && value.trim() === '';
}
isBlankString.expectation = 'be a blank string';
isBlankString.jsonSchema = { type: 'string', pattern: '^\\s*$' };
