// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield

import { isFunction } from '@openinf/util-core';
import type { Guard, Validator } from '@openinf/util-core';
import { curlyQuote } from '@openinf/util-text';

import { _describeIssues } from '../_internal/_describe-issues';
import { _stringifyValue } from '../_internal/_stringify-value';
import { AssertionError } from '../errors/assertion-error';

/**
 * The maximum length to show of the stringified value
 * @ignore
 */
const maxValueStrLength = 150;

function expectationOf(validator: Validator): string {
  return typeof validator.expectation === 'function'
    ? validator.expectation()
    : (validator.expectation ?? 'be valid');
}

/**
 * Asserts that a value satisfies a provided guard and is therefore of the type
 * returned by the guard.
 *
 * When the guard is made from others, as {@link hasInterface} makes one, the
 * message also names up to three parts of the value that are wrong, and says
 * what each has to be.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param guard The guard to call with the value.
 * @param value The value to check.
 * @param name An optional name for the value to use in the error message.
 * @param expectation An optional expectation string to use in the error
 * message. Will override the expectation string attached to the guard.
 * @example
 * ```ts
 * import { assertValue } from '@openinf/assert';
 * import { isString } from '@openinf/util-core';
 *
 * function greet(name: unknown): string {
 *   assertValue(isString, name, 'name');
 *   return `Hello, ${name}`; // narrowed to `string`
 * }
 *
 * greet('Ada'); // ↪ 'Hello, Ada'
 *
 * try {
 *   greet(42);
 * } catch (error) {
 *   // The name is quoted with curly quotes where the terminal supports them.
 *   (error as Error).message.includes('to be a string'); // ↪ true
 * }
 * ```
 * @example
 * Finding out which part of an object is wrong:
 * ```ts
 * import { assertValue } from '@openinf/assert';
 * import { hasInterface, isNumber, isString } from '@openinf/util-core';
 *
 * const isUser = hasInterface<{ name: string; age: number }>('User', {
 *   name: isString,
 *   age: isNumber,
 * });
 *
 * try {
 *   assertValue(isUser, { name: 'Ada', age: '36' }, 'user');
 * } catch (error) {
 *   // Expected “user” to implement 'User' but received:
 *   // {"name":"Ada","age":"36"} (“age” has to be a number)
 *   (error as Error).message.includes('has to be a number'); // ↪ true
 * }
 * ```
 */
export function assertValue<T>(
  guard: Guard<T> | (() => Guard<T>),
  value: unknown,
  name?: string,
  expectation?: string
): asserts value is T;
/**
 * Asserts that a value satisfies a provided validator.
 * @param validator The validator to call with the value.
 * @param value The value to check.
 * @param name An optional name for the value to be used in the error message.
 * @param expectation An optional expectation string to use in the error
 * message. Will override the expectation string attached to the validator.
 */
export function assertValue(
  validator: Validator | (() => Validator),
  value: unknown,
  name?: string,
  expectation?: string
): void;
export function assertValue(
  validator: Validator | (() => Validator),
  value: unknown,
  name?: string,
  expectation?: string
): void {
  let resolvedValidator = validator as Validator;
  let result: unknown = resolvedValidator(value);

  if (isFunction(result)) {
    resolvedValidator = result as Validator;
    result = resolvedValidator(value);
  }

  if (!result) {
    let valueStr = _stringifyValue(value);
    if (valueStr.length > maxValueStrLength) {
      valueStr = `${valueStr.slice(0, maxValueStrLength)}...`;
    }

    throw new AssertionError(
      `Expected ${name ? curlyQuote(name) : 'value'} to ${
        expectation ?? expectationOf(resolvedValidator)
      } but received: ${valueStr}${_describeIssues(resolvedValidator, value)}`
    );
  }
}
