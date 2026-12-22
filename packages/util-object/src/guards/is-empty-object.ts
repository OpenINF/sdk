// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from jQuery

/**
 * Check to see if an object is empty (contains no enumerable properties).
 * @since 3.0.0
 * @category Fundamental Objects
 * @param obj The object to check.
 * @returns `true` if a `for...in` loop over the object visits no property,
 * own or inherited; else, `false`.
 * @example
 * ```ts
 * import { isEmptyObject } from '@openinf/util-object';
 *
 * isEmptyObject({}); // ↪ true
 * isEmptyObject({ a: 1 }); // ↪ false
 * ```
 */
export function isEmptyObject<P extends PropertyKey>(
  obj: Record<P, unknown>
): boolean {
  for (const _name in obj) {
    return false;
  }
  return true;
}
