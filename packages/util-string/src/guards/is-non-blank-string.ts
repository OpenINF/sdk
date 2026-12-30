// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '@openinf/util-core';

/**
 * A string with something in it other than whitespace.
 * @since 3.0.0
 * @category Text Processing
 */
export type NonBlankString = Tagged<string, '__NonBlankString__'>;

/**
 * Detects whether `value` is a string with something in it other than
 * whitespace, which is what a form field that has to be filled in needs.
 * @since 3.0.0
 * @category Text Processing
 * @param value The value to identify.
 * @returns `true` if `value` is a non-blank string; else, `false`.
 * @example
 * ```ts
 * import { isNonBlankString } from '@openinf/util-string';
 *
 * isNonBlankString('a'); // ↪ true
 *
 * isNonBlankString(' '); // ↪ false
 *
 * isNonBlankString(''); // ↪ false
 * ```
 */
export function isNonBlankString(value: unknown): value is NonBlankString {
  return typeof value === 'string' && value.trim() !== '';
}
isNonBlankString.expectation = 'be a non-blank string';
isNonBlankString.jsonSchema = { type: 'string', pattern: '\\S' };
