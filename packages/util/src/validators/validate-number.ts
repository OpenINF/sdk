// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Node.js

import { isNumber, isString } from '@openinf/util-core';
import { InvalidArgTypeError } from '@openinf/util-errors';

import { assertValue } from '../helpers/assert-value';

/**
 * Asserts that `value` is a number primitive. A `Number` object is refused.
 *
 * `NaN` passes, since it is a number; use `validateInt32` or `validateUint32`
 * where the value also has to be a usable integer.
 * @since 3.0.0
 * @category Data Types and Values
 * @param value The argument to check.
 * @param argName The argument's name, used in the error message.
 * @throws {InvalidArgTypeError} if `value` is not a number.
 * @example
 * ```ts
 * import { validateNumber } from '@openinf/util';
 *
 * validateNumber(3.5, 'ratio'); // passes
 *
 * try {
 *   validateNumber('3.5', 'ratio');
 * } catch (error) {
 *   (error as { code?: string }).code; // ↪ 'ERR_INVALID_ARG_TYPE'
 * }
 * ```
 */
export function validateNumber(
  value: unknown,
  argName: string
): asserts value is number {
  assertValue(isString, argName);
  if (!isNumber(value)) throw new InvalidArgTypeError(argName, 'number', value);
}
