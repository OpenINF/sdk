// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '@openinf/util-core';
import { isObjectLike } from '@openinf/util-core';

import { isEmptyObject } from './is-empty-object';

/**
 * An object with an enumerable property.
 * @since 3.0.0
 * @category Fundamental Objects
 */
export type NonEmptyObject = Tagged<object, '__NonEmptyObject__'>;

/**
 * Detects whether `value` is an object that has an enumerable property, its own
 * or inherited: an object that is not empty, as
 * {@link isEmptyObject} tells.
 * @since 3.0.0
 * @category Fundamental Objects
 * @param value The value to identify.
 * @returns `true` if `value` is a non-empty object; else, `false`.
 * @example
 * ```ts
 * import { isNonEmptyObject } from '@openinf/util-object';
 *
 * isNonEmptyObject({ a: 1 }); // ↪ true
 *
 * isNonEmptyObject({}); // ↪ false
 *
 * isNonEmptyObject(null); // ↪ false
 * ```
 */
export function isNonEmptyObject(value: unknown): value is NonEmptyObject {
  return isObjectLike(value) && !isEmptyObject(value);
}
isNonEmptyObject.expectation = 'be a non-empty object';
isNonEmptyObject.jsonSchema = { type: 'object', minProperties: 1 };
