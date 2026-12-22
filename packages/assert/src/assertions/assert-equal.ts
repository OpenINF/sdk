// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeScript

import type { AnyFunction } from '@openinf/util-core';

import { _stringifyValue } from '../_internal/_stringify-value';
import { fail } from '../helpers/fail';

/**
 * Asserts that `a` is strictly equal (`===`) to `b`.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param a The actual value.
 * @param b The expected value.
 * @param msg An optional message to include in the thrown error.
 * @param msg2 An optional second message to append to `msg`.
 * @param stackCrawlMark The function to use as the top of the stack trace.
 * @throws { AssertionError } if `a` is not strictly equal to `b`.
 * @example
 * ```ts
 * import { assertEqual } from '@openinf/assert';
 *
 * assertEqual(2 + 2, 4); // passes
 *
 * try {
 *   assertEqual(2 + 2, 5, 'Arithmetic is broken.');
 * } catch (error) {
 *   (error as Error).message; // ↪ 'Expected 4 === 5. Arithmetic is broken.'
 * }
 * ```
 */
export function assertEqual<T>(
  a: T,
  b: T,
  msg?: string,
  msg2?: string,
  stackCrawlMark?: AnyFunction
): void {
  if (a !== b) {
    const message = [msg, msg2].filter(Boolean).join(' ');
    fail(
      `Expected ${_stringifyValue(a)} === ${_stringifyValue(b)}` +
        (message ? `. ${message}` : ''),
      stackCrawlMark || assertEqual
    );
  }
}
