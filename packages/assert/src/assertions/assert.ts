// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield.

import { AssertionError } from '../errors/assertion-error';

/**
 * Asserts that an expression evaluates to `true` or throws an error if not.
 *
 * Only `true` itself passes. A truthy value such as `'text'` or `1` throws, so
 * write the comparison out: `assert(name !== '')`, not `assert(name)`.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param expression An expression to assert is true.
 * @param msg The message to use in the thrown error. Accepts a function that
 * can be called to generate the message to improve performance.
 * @throws { AssertionError } if `expression` does not evaluate to `true`.
 * @example
 * ```ts
 * import { assert } from '@openinf/assert';
 *
 * function half(n: number): number {
 *   assert(n % 2 === 0, () => `Expected an even number, got ${n}`);
 *   return n / 2;
 * }
 *
 * half(8); // ↪ 4
 *
 * try {
 *   half(3);
 * } catch (error) {
 *   (error as Error).message; // ↪ 'Expected an even number, got 3'
 * }
 * ```
 */
export function assert(
  expression: unknown,
  msg?: string | (() => string)
): asserts expression {
  if (expression !== true) {
    // Only call the message function if the expression doesn't evaluate to true.
    if (typeof msg === 'function') msg = msg();
    throw new AssertionError(msg ?? 'Assertion failed');
  }
}
