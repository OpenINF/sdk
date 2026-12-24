// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard, Tagged } from '@openinf/util-core';

/**
 * A number that is infinite.
 * @since 3.0.0
 * @category Numbers and Dates
 */
export type Infinite = Tagged<number, '__Infinite__'>;

/**
 * Detects whether `value` is
 * [`Infinity`](https://mdn.io/Global_Objects/Infinity) or `-Infinity`.
 * @since 3.0.0
 * @category Numbers and Dates
 * @param value The value to identify.
 * @returns `true` if `value` is Infinity or -Infinity; else, `false`.
 * @example
 * ```ts
 * import { isInfinite } from '@openinf/util-number';
 *
 * isInfinite(-Infinity); // ↪ true
 *
 * isInfinite(Number.MAX_VALUE); // ↪ false
 *
 * isInfinite('Infinity'); // ↪ false
 * ```
 */
export function isInfinite(value: unknown): value is Infinite {
  return value === Infinity || value === -Infinity;
}
(isInfinite as Guard).expectation = 'be Infinity or -Infinity';
