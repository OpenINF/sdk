// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '@openinf/util-core';

import { isInteger } from './is-integer';

/**
 * An integer that is even.
 * @since 3.0.0
 * @category Numbers and Dates
 */
export type EvenInteger = Tagged<number, '__EvenInteger__'>;

/**
 * Detects whether `value` is an even integer. Zero is even.
 * @since 3.0.0
 * @category Numbers and Dates
 * @param value The value to identify.
 * @returns `true` if `value` is an even integer; else, `false`.
 * @example
 * ```ts
 * import { isEvenInteger } from '@openinf/util-number';
 *
 * isEvenInteger(4); // ↪ true
 *
 * isEvenInteger(3); // ↪ false
 *
 * isEvenInteger(4.2); // ↪ false
 * ```
 */
export function isEvenInteger(value: unknown): value is EvenInteger {
  return isInteger(value) && value % 2 === 0;
}
isEvenInteger.expectation = 'be an even integer';
isEvenInteger.jsonSchema = { type: 'integer', multipleOf: 2 };
