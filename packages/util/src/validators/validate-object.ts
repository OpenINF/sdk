// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Node.js.

import { isFunction, isString } from '@openinf/util-core';
import { InvalidArgTypeError } from '@openinf/util-errors';

import { assertValue } from '../helpers/assert-value';

/**
 * Which borderline values `validateObject` accepts as an object.
 * @since 3.0.0
 * @category Data Types and Values
 */
export interface ConformanceDescriptor {
  nullable: boolean;
  allowArray: boolean;
  allowFunction: boolean;
}

/**
 * Asserts that `value` is an object, with `null`, arrays and functions each
 * refused unless the descriptor allows them.
 * @since 3.0.0
 * @category Data Types and Values
 * @param value The argument to check.
 * @param argName The argument's name, used in the error message.
 * @param descriptor Which of the borderline cases to accept.
 * @param descriptor.nullable Whether `null` is accepted.
 * @param descriptor.allowArray Whether an array is accepted.
 * @param descriptor.allowFunction Whether a function is accepted.
 * @throws {InvalidArgTypeError} if `value` is not an object the descriptor
 * allows.
 * @example
 * ```ts
 * import { validateObject } from '@openinf/util';
 *
 * validateObject({}, 'options', { nullable: false, allowArray: false, allowFunction: false }); // passes
 *
 * try {
 *   validateObject([], 'options', { nullable: false, allowArray: false, allowFunction: false });
 * } catch (error) {
 *   (error as { code?: string }).code; // ↪ 'ERR_INVALID_ARG_TYPE'
 * }
 * ```
 */
export function validateObject<const D extends ConformanceDescriptor>(
  value: unknown,
  argName: string,
  { nullable, allowArray, allowFunction }: D
): asserts value is object | (D['nullable'] extends false ? never : null) {
  assertValue(isString, argName);

  if (
    (!nullable && value === null) ||
    (!allowArray && Array.isArray(value)) ||
    (typeof value !== 'object' && (!allowFunction || !isFunction(value)))
  ) {
    throw new InvalidArgTypeError(argName, 'Object', value);
  }
}
