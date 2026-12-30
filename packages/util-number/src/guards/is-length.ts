// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '@openinf/util-core';

import { isInteger } from './is-integer';

/**
 * A number usable as the length of an array-like value.
 * @since 3.0.0
 * @category Type Conversion
 */
export type Length = Tagged<number, '__Length__'>;

/**
 * Checks if `value` is a valid array-like length.
 *
 * **Note:** This method is loosely based on
 * [`ToLength`](http://ecma-international.org/ecma-262/11.0/#sec-tolength).
 * @since 3.0.0
 * @category Type Conversion
 * @param value The value to identify.
 * @returns `true` if `value` is a valid length; else, `false`.
 * @example
 * ```ts
 * import { isLength } from '@openinf/util-number';
 *
 * isLength(3); // ↪ true
 *
 * isLength(Number.MIN_VALUE); // ↪ false
 *
 * isLength(Infinity); // ↪ false
 *
 * isLength('3'); // ↪ false
 * ```
 */
export function isLength(value: unknown): value is Length {
  return isInteger(value) && value > -1 && value <= Number.MAX_SAFE_INTEGER;
}
isLength.expectation = 'be a valid length';
isLength.jsonSchema = {
  type: 'integer',
  minimum: 0,
  maximum: Number.MAX_SAFE_INTEGER,
};
