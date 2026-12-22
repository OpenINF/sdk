// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Node.js

import { isBoolean, isString } from '@openinf/util-core';
import { InvalidArgTypeError } from '@openinf/util-errors';

import { assertValue } from '../helpers/assert-value';

/**
 * Asserts that `value` is a boolean primitive. A `Boolean` object is refused.
 * @since 3.0.0
 * @category Data Types and Values
 * @param value The argument to check.
 * @param argName The argument's name, used in the error message.
 * @throws {InvalidArgTypeError} if `value` is not a boolean.
 * @example
 * ```ts
 * import { validateBoolean } from '@openinf/util';
 *
 * validateBoolean(true, 'verbose'); // passes
 *
 * try {
 *   validateBoolean('yes', 'verbose');
 * } catch (error) {
 *   (error as { code?: string }).code; // ↪ 'ERR_INVALID_ARG_TYPE'
 * }
 * ```
 */
export function validateBoolean(
  value: unknown,
  argName: string
): asserts value is boolean {
  assertValue(isString, argName);
  if (!isBoolean(value))
    throw new InvalidArgTypeError(argName, 'boolean', value);
}
