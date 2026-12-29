// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Node.js

import { _inspect, isString } from '@openinf/util-core';
import { InvalidArgValueError } from '@openinf/util-errors';
import { curlyQuote } from '@openinf/util-text';

import { assertValue } from '../helpers/assert-value';

/**
 * Quotes a string the way the error messages do, and writes the rest so that
 * values of different types can be told apart.
 * @param value The value to describe.
 * @returns The value as it should read in a message.
 */
function describe(value: unknown): string {
  return isString(value)
    ? curlyQuote(value)
    : _inspect(value, { breakLength: Infinity, compact: true });
}

/**
 * Asserts that `value` is one of the values in `oneOf`, compared with
 * `Array.prototype.includes`, which counts `NaN` as equal to itself.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param value The argument to check.
 * @param argName The argument's name, used in the error message.
 * @param oneOf The values accepted.
 * @throws {InvalidArgValueError} if `value` is none of them.
 * @example
 * ```ts
 * import { validateOneOf } from '@openinf/util';
 *
 * validateOneOf('utf8', 'encoding', ['utf8', 'latin1']); // passes
 *
 * try {
 *   validateOneOf('ascii', 'encoding', ['utf8', 'latin1']);
 * } catch (error) {
 *   (error as { code?: string }).code; // ↪ 'ERR_INVALID_ARG_VALUE'
 * }
 * ```
 */
export function validateOneOf<const T>(
  value: unknown,
  argName: string,
  oneOf: readonly T[]
): asserts value is T {
  assertValue(isString, argName);

  if (!oneOf.includes(value as T)) {
    throw new InvalidArgValueError(
      argName,
      value,
      `must be one of: ${oneOf.map(describe).join(', ')}`
    );
  }
}
