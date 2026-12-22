// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeScript

import type { AnyFunction } from '@openinf/util-core';

import { fail } from '../helpers/fail';

/**
 * Asserts that `a` is greater than or equal to `b`.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param a The actual value.
 * @param b The value `a` must be greater than or equal to.
 * @param stackCrawlMark The function to use as the top of the stack trace.
 * @throws { AssertionError } if `a` is less than `b`.
 * @example
 * ```ts
 * import { assertGreaterThanOrEqual } from '@openinf/assert';
 *
 * assertGreaterThanOrEqual(3, 3); // passes
 *
 * try {
 *   assertGreaterThanOrEqual(2, 3);
 * } catch (error) {
 *   (error as Error).message; // ↪ 'Expected 2 >= 3'
 * }
 * ```
 */
export function assertGreaterThanOrEqual(
  a: number,
  b: number,
  stackCrawlMark?: AnyFunction
): void {
  if (!(a >= b)) {
    fail(`Expected ${a} >= ${b}`, stackCrawlMark || assertGreaterThanOrEqual);
  }
}
