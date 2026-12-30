// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * Detects whether `value` is strictly an `Object` **and** _not_ a `Function`
 * (even though functions are objects in JavaScript).
 * @since 3.0.0
 * @category Data Types and Values
 * @param value The value to identify.
 * @returns `true` if `value` is an object; else, `false`.
 * @example
 * ```ts
 * import { isObject } from '@openinf/util-core';
 *
 * isObject({}); // ↪ true
 *
 * isObject(null); // ↪ false
 *
 * isObject(() => {}); // ↪ false
 * ```
 */
export function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}
isObject.expectation = 'be an Object';
isObject.jsonSchema = { type: ['object', 'array'] };
