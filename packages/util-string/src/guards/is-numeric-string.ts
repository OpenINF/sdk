// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '@openinf/util-core';

/**
 * A string that `Number` reads as a number.
 * @since 3.0.0
 * @category Text Processing
 */
export type NumericString = Tagged<string, '__NumericString__'>;

/**
 * Detects whether `value` is a string that `Number` reads as a number.
 *
 * It takes whatever `Number` takes: spaces around the digits, an exponent, a
 * `0x`, `0o` or `0b` prefix, and `Infinity`. A blank string, which `Number`
 * reads as zero, is refused.
 * @since 3.0.0
 * @category Text Processing
 * @param value The value to identify.
 * @returns `true` if `value` is a numeric string; else, `false`.
 * @example
 * ```ts
 * import { isNumericString } from '@openinf/util-string';
 *
 * isNumericString('1.5'); // ↪ true
 *
 * isNumericString('1.5px'); // ↪ false
 *
 * isNumericString(''); // ↪ false
 * ```
 */
export function isNumericString(value: unknown): value is NumericString {
  return (
    typeof value === 'string' &&
    value.trim() !== '' &&
    !Number.isNaN(Number(value))
  );
}
isNumericString.expectation = 'be a numeric string';
isNumericString.jsonSchema = { type: 'string' };
