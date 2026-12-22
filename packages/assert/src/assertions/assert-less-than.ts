// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeScript

import type { AnyFunction } from '@openinf/util-core';

import { fail } from '../helpers/fail';

/**
 * Asserts that `a` is strictly less than `b`.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param a The actual value.
 * @param b The value `a` must be less than.
 * @param msg An optional message to include in the thrown error.
 * @param stackCrawlMark The function to use as the top of the stack trace.
 * @throws { AssertionError } if `a` is greater than or equal to `b`.
 * @example
 * ```ts
 * import { assertLessThan } from '@openinf/assert';
 *
 * assertLessThan(1, 2); // passes
 *
 * try {
 *   assertLessThan(2, 2, 'The index is out of range.');
 * } catch (error) {
 *   (error as Error).message; // ↪ 'Expected 2 < 2. The index is out of range.'
 * }
 * ```
 */
export function assertLessThan(
  a: number,
  b: number,
  msg?: string,
  stackCrawlMark?: AnyFunction
): void {
  if (!(a < b)) {
    fail(
      `Expected ${a} < ${b}` + (msg ? `. ${msg}` : ''),
      stackCrawlMark || assertLessThan
    );
  }
}
