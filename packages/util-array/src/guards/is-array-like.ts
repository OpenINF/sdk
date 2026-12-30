// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from jQuery

import { isArray, isFunction, isNullish } from '@openinf/util-core';

/**
 * Checks if `value` is array-like. A value is considered array-like if it's
 * not a function and has a `value.length` that's an integer greater than or
 * equal to `0` and less than or equal to `Number.MAX_SAFE_INTEGER`.
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is array-like; else, `false`.
 * @example
 * ```ts
 * import { isArrayLike } from '@openinf/util-array';
 *
 * isArrayLike([1, 2, 3]); // ↪ true
 *
 * isArrayLike({ 0: 'a', 1: 'b', length: 2 }); // ↪ true
 *
 * isArrayLike('abc'); // ↪ true
 *
 * isArrayLike(Function); // ↪ false
 * ```
 */
export function isArrayLike(value: unknown): value is ArrayLike<unknown> {
  if (isNullish(value) || isFunction(value)) {
    return false;
  }

  if (isArray(value)) {
    return true;
  }

  const length = (value as { length?: unknown }).length;

  return (
    typeof length === 'number' &&
    Number.isInteger(length) &&
    length >= 0 &&
    length <= Number.MAX_SAFE_INTEGER
  );
}
isArrayLike.expectation = 'be array-like';
isArrayLike.jsonSchema = {
  anyOf: [
    { type: ['string', 'array'] },
    {
      type: 'object',
      properties: {
        length: {
          type: 'integer',
          minimum: 0,
          maximum: Number.MAX_SAFE_INTEGER,
        },
      },
      required: ['length'],
    },
  ],
};
