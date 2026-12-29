// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '../types';

/**
 * A value that is object-like.
 * @since 3.0.0
 * @category Data Types and Values
 */
export type ObjectLike = Tagged<Record<string, unknown>, '__ObjectLike__'>;

/**
 * Detects whether `value` is an object or function. A value is object-like if
 * it has a `typeof` result of "object" or "function" and is not `null`.
 * Because `null` unexpectedly has a `typeof` result of "object", its exclusion
 * is special-cased to avoid false-positives.
 * @since 3.0.0
 * @category Data Types and Values
 * @param value The value to identify.
 * @returns `true` if `value` is an object; else, `false`.
 * @example
 * ```ts
 * import { isObjectLike } from '@openinf/util-core';
 *
 * isObjectLike({}); // ↪ true
 *
 * isObjectLike([1, 2, 3]); // ↪ true
 *
 * isObjectLike(() => {}); // ↪ true
 *
 * isObjectLike(null); // ↪ false
 * ```
 */
export function isObjectLike(value: unknown): value is ObjectLike {
  return (
    value !== null && (typeof value === 'object' || typeof value === 'function')
  );
}
isObjectLike.expectation = 'be object-like';
isObjectLike.jsonSchema = { type: ['object', 'array'] };
