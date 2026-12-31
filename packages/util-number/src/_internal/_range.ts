// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

/**
 * Creates a guard that tests if a value passes another guard and is within two
 * limits.
 * @private
 * @param guard The other guard.
 * @param type What JSON Schema calls the type that the other guard takes.
 * @param name What the other guard takes, for a message, such as `an integer`.
 * @param min The smallest number to accept, or `-Infinity`.
 * @param max The largest number to accept, or `Infinity`.
 * @returns The guard.
 * @throws {RangeError} When nothing is within the limits.
 */
export function _inRange<T extends number>(
  guard: Guard<number>,
  type: 'integer' | 'number',
  name: string,
  min: number,
  max: number
): Guard<T> {
  const [first, last] =
    type === 'integer' ? [Math.ceil(min), Math.floor(max)] : [min, max];
  if (!(first <= last && first < Infinity && last > -Infinity)) {
    throw new RangeError(
      `Expected limits to have ${name} between them, but got ${min} and ${max}`
    );
  }
  const hasMin = min > -Infinity;
  const hasMax = max < Infinity;
  const isInRange: Guard<T> = (value: unknown): value is T =>
    guard(value) && value >= min && value <= max;
  isInRange.expectation = `be ${name}${
    hasMin && hasMax
      ? ` from ${min} to ${max}`
      : hasMin
        ? ` of at least ${min}`
        : hasMax
          ? ` of at most ${max}`
          : ''
  }`;
  // JSON has no infinity.
  isInRange.jsonSchema = {
    type,
    ...(hasMin && { minimum: min }),
    ...(hasMax && { maximum: max }),
  };
  return isInRange;
}
