// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeScript

import type { AnyFunction } from '@openinf/util-core';

import { fail } from '../helpers/fail';

/**
 * Asserts that `a` is less than or equal to `b`.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param a The actual value.
 * @param b The value `a` must be less than or equal to.
 * @param stackCrawlMark The function to use as the top of the stack trace.
 * @throws { AssertionError } if `a` is greater than `b`.
 * @example
 * ```ts
 * import { assertLessThanOrEqual } from '@openinf/assert';
 *
 * assertLessThanOrEqual(2, 2); // passes
 *
 * try {
 *   assertLessThanOrEqual(3, 2);
 * } catch (error) {
 *   (error as Error).message; // ↪ 'Expected 3 <= 2'
 * }
 * ```
 */
export function assertLessThanOrEqual(
  a: number,
  b: number,
  stackCrawlMark?: AnyFunction
): void {
  if (!(a <= b)) {
    fail(`Expected ${a} <= ${b}`, stackCrawlMark || assertLessThanOrEqual);
  }
}
