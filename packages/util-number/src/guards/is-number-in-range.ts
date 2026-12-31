// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard, Tagged } from '@openinf/util-core';

import { _inRange } from '../_internal/_range';
import { isFiniteNumber } from './is-finite-number';

/**
 * A number within the limits given to {@link isNumberInRange}.
 * @since 3.2.0
 * @category Numbers and Dates
 */
export type NumberInRange = Tagged<number, '__NumberInRange__'>;

/**
 * Creates a guard that tests if a value is a finite number from `min` to `max`,
 * both included.
 *
 * A failed check can still be a number, so the guard refines to
 * {@link NumberInRange} rather than excluding all numbers. The type is the same
 * for all limits. Where a value has to be told from one within others, name a
 * type of your own: `isNumberInRange<Percentage>(0, 100)`.
 * @since 3.2.0
 * @category Numbers and Dates
 * @template T The type a number within the limits is refined to.
 * @param min The smallest number to accept, or `-Infinity` for no such limit.
 * @param max The largest number to accept. Without it, there is no such limit.
 * @returns The guard.
 * @throws {RangeError} When no number is within the limits.
 * @see isIntegerInRange
 * @example
 * ```ts
 * import { isNumberInRange } from '@openinf/util-number';
 *
 * const isPercentage = isNumberInRange(0, 100);
 *
 * isPercentage(12.5); // ↪ true
 *
 * isPercentage(101); // ↪ false
 *
 * isPercentage('12.5'); // ↪ false
 * ```
 */
export function isNumberInRange<T extends number = NumberInRange>(
  min: number,
  max: number = Infinity
): Guard<T> {
  return _inRange(isFiniteNumber, 'number', 'a finite number', min, max);
}
