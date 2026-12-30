// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * Detects whether `value` can be the key of a property as it stands: a string, a
 * number or a symbol. Any other value is turned into a string first.
 * @since 3.0.0
 * @category Data Types and Values
 * @param value The value to identify.
 * @returns `true` if `value` is a property key; else, `false`.
 * @example
 * ```ts
 * import { isPropertyKey } from '@openinf/util-core';
 *
 * isPropertyKey('a'); // ↪ true
 *
 * isPropertyKey(0); // ↪ true
 *
 * isPropertyKey(null); // ↪ false
 * ```
 */
export function isPropertyKey(value: unknown): value is PropertyKey {
  return (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'symbol'
  );
}
isPropertyKey.expectation = 'be a property key';
isPropertyKey.jsonSchema = { type: ['string', 'number'] };
