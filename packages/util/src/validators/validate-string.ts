// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Node.js

import { isString } from '@openinf/util-core';
import { InvalidArgTypeError } from '@openinf/util-errors';

import { assertValue } from '../helpers/assert-value';

/**
 * Asserts that `value` is a string primitive. A `String` object is refused.
 * @since 3.0.0
 * @category Data Types and Values
 * @param value The argument to check.
 * @param argName The argument's name, used in the error message.
 * @throws {InvalidArgTypeError} if `value` is not a string.
 * @example
 * ```ts
 * import { validateString } from '@openinf/util';
 *
 * validateString('utf8', 'encoding'); // passes
 *
 * try {
 *   validateString(8, 'encoding');
 * } catch (error) {
 *   (error as { code?: string }).code; // ↪ 'ERR_INVALID_ARG_TYPE'
 * }
 * ```
 */
export function validateString(
  value: unknown,
  argName: string
): asserts value is string {
  assertValue(isString, argName);
  if (!isString(value)) throw new InvalidArgTypeError(argName, 'string', value);
}
