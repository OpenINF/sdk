// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Node.js

import { isFunction, isString, type AnyFunction } from '@openinf/util-core';
import { InvalidArgTypeError } from '@openinf/util-errors';

import { assertValue } from '../helpers/assert-value';

/**
 * Asserts that `value` is callable. Classes count, since they are functions.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param value The argument to check.
 * @param argName The argument's name, used in the error message.
 * @throws {InvalidArgTypeError} if `value` is not a function.
 * @example
 * ```ts
 * import { validateFunction } from '@openinf/util';
 *
 * validateFunction(() => {}, 'callback'); // passes
 *
 * try {
 *   validateFunction('run', 'callback');
 * } catch (error) {
 *   (error as { code?: string }).code; // ↪ 'ERR_INVALID_ARG_TYPE'
 * }
 * ```
 */
export function validateFunction(
  value: unknown,
  argName: string
): asserts value is AnyFunction {
  assertValue(isString, argName);
  if (!isFunction(value))
    throw new InvalidArgTypeError(argName, 'Function', value);
}
