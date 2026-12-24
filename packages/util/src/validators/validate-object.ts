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
  /** Whether `null` is accepted. It is not by default. */
  nullable?: boolean;
  /** Whether an array is accepted. It is not by default. */
  allowArray?: boolean;
  /** Whether a function is accepted. It is not by default. */
  allowFunction?: boolean;
}

/**
 * `null`, unless the descriptor is known to refuse it. A union of descriptors
 * is taken one at a time, since only the keys they share are keys of it.
 */
type NullIfAllowed<D extends ConformanceDescriptor> = D extends unknown
  ? 'nullable' extends keyof D
    ? D['nullable'] extends false | undefined
      ? never
      : null
    : never
  : never;

/**
 * Asserts that `value` is an object, with `null`, arrays and functions each
 * refused unless the descriptor allows them.
 * @since 3.0.0
 * @category Data Types and Values
 * @param value The argument to check.
 * @param argName The argument's name, used in the error message.
 * @param descriptor Which of the borderline cases to accept, none by default.
 * @throws {InvalidArgTypeError} if `value` is not an object the descriptor
 * allows.
 * @example
 * ```ts
 * import { validateObject } from '@openinf/util';
 *
 * validateObject({}, 'options'); // passes
 * validateObject([], 'options', { allowArray: true }); // passes
 *
 * try {
 *   validateObject([], 'options');
 * } catch (error) {
 *   (error as { code?: string }).code; // ↪ 'ERR_INVALID_ARG_TYPE'
 * }
 * ```
 */
export function validateObject<const D extends ConformanceDescriptor = {}>(
  value: unknown,
  argName: string,
  descriptor?: D
): asserts value is object | NullIfAllowed<D> {
  const {
    nullable = false,
    allowArray = false,
    allowFunction = false,
  }: ConformanceDescriptor = descriptor ?? {};
  assertValue(isString, argName);

  if (
    (!nullable && value === null) ||
    (!allowArray && Array.isArray(value)) ||
    (typeof value !== 'object' && (!allowFunction || !isFunction(value)))
  ) {
    throw new InvalidArgTypeError(argName, 'Object', value);
  }
}
