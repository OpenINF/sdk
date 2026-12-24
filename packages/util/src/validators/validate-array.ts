// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Node.js

import { isArray, isString } from '@openinf/util-core';
import {
  InvalidArgTypeError,
  InvalidArgValueError,
} from '@openinf/util-errors';
import { isLength } from '@openinf/util-number';

import { assertValue } from '../helpers/assert-value';

/**
 * Asserts that `value` is an array holding at least `minLength` elements.
 * @since 3.0.0
 * @category Indexed Collections
 * @param value The argument to check.
 * @param argName The argument's name, used in the error message.
 * @param minLength The fewest elements the array may hold, none by default.
 * @throws {InvalidArgTypeError} if `value` is not an array.
 * @throws {InvalidArgValueError} if it holds fewer than `minLength` elements.
 * @example
 * ```ts
 * import { validateArray } from '@openinf/util';
 *
 * validateArray([1, 2], 'items', 1); // passes
 *
 * try {
 *   validateArray([], 'items', 1);
 * } catch (error) {
 *   (error as { code?: string }).code; // ↪ 'ERR_INVALID_ARG_VALUE'
 * }
 * ```
 */
export function validateArray(
  value: unknown,
  argName: string,
  minLength = 0
): asserts value is unknown[] {
  assertValue(isString, argName);
  assertValue(isLength, minLength);
  if (!isArray(value)) throw new InvalidArgTypeError(argName, 'Array', value);
  if (value.length < minLength) {
    // Node's wording. The bound is inclusive: an array holding exactly
    // `minLength` elements passes.
    const reason = `must have a length of at least ${minLength}`;
    throw new InvalidArgValueError(argName, value, reason);
  }
}
