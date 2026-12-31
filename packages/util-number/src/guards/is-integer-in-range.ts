// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

import { _inRange } from '../_internal/_range';
import { isInteger, type Integer } from './is-integer';
import type { NumberInRange } from './is-number-in-range';

/**
 * An integer within the limits given to {@link isIntegerInRange}.
 * @since 3.2.0
 * @category Numbers and Dates
 */
export type IntegerInRange = Integer & NumberInRange;

/**
 * Creates a guard that tests if a value is an integer from `min` to `max`, both
 * included.
 *
 * A failed check can still be a number, so the guard refines to
 * {@link IntegerInRange} rather than excluding all numbers. The type is the same
 * for all limits. Where a value has to be told from one within others, name a
 * type of your own: `isIntegerInRange<Port>(1, 65_535)`.
 * @since 3.2.0
 * @category Numbers and Dates
 * @template T The type an integer within the limits is refined to.
 * @param min The smallest integer to accept, or `-Infinity` for no such limit.
 * @param max The largest integer to accept. Without it, there is no such limit.
 * @returns The guard.
 * @throws {RangeError} When no integer is within the limits.
 * @see isNumberInRange, isInteger
 * @example
 * ```ts
 * import { isIntegerInRange } from '@openinf/util-number';
 *
 * const isPort = isIntegerInRange(1, 65_535);
 *
 * isPort(443); // ↪ true
 *
 * isPort(0); // ↪ false
 *
 * isPort(80.5); // ↪ false
 * ```
 */
export function isIntegerInRange<T extends number = IntegerInRange>(
  min: number,
  max: number = Infinity
): Guard<T> {
  return _inRange(isInteger, 'integer', 'an integer', min, max);
}
