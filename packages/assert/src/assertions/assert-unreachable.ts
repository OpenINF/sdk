// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield

import { AssertionError } from '../errors/assertion-error';

/**
 * Asserts that the given call is never reached. Will always throw if called.
 * Useful for ending branches that TypeScript can't prove are unreachable.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param msg The message to throw.
 * @throws { AssertionError } always.
 * @example
 * ```ts
 * import { assertUnreachable } from '@openinf/assert';
 *
 * type Shape = { kind: 'circle'; r: number } | { kind: 'square'; side: number };
 *
 * function area(shape: Shape): number {
 *   switch (shape.kind) {
 *     case 'circle':
 *       return Math.PI * shape.r ** 2;
 *     case 'square':
 *       return shape.side ** 2;
 *     default:
 *       return assertUnreachable(`Unknown shape ${String(shape)}`);
 *   }
 * }
 *
 * area({ kind: 'square', side: 3 }); // ↪ 9
 * ```
 */
export function assertUnreachable(
  msg: string = 'Statement should not be reachable'
): never {
  throw new AssertionError(msg);
}
