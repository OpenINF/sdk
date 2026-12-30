// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from jQuery

import { isObjectLike } from '@openinf/util-core';

/**
 * Detects whether `value` is an object with no enumerable properties, its own or
 * inherited.
 * @since 3.0.0
 * @category Fundamental Objects
 * @param value The value to identify.
 * @returns `true` if `value` is an object, and a `for...in` loop over it visits
 * no property; else, `false`.
 * @example
 * ```ts
 * import { isEmptyObject } from '@openinf/util-object';
 *
 * isEmptyObject({}); // ↪ true
 * isEmptyObject({ a: 1 }); // ↪ false
 * isEmptyObject(null); // ↪ false
 * ```
 */
export function isEmptyObject(value: unknown): boolean {
  if (!isObjectLike(value)) return false;
  for (const _name in value) {
    return false;
  }
  return true;
}
isEmptyObject.expectation = 'be an empty object';
isEmptyObject.jsonSchema = { type: 'object', maxProperties: 0 };
