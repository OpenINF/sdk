// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '../types';
import { withConversion } from './with-conversion';

// As JSON writes a number, or with a point at either end.
const decimal = /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

/**
 * Creates a guard that has {@link clean} read a number or a boolean from text,
 * which is all that a form, a URL or an environment variable can hold.
 *
 * It reads decimal numbers, and `true` and `false` in small or capital letters,
 * as spreadsheets write them, with or without spaces around them. Other text is
 * refused: an empty one is not `0`, and `'no'` is not `false`. So is a number that
 * the other guard refuses.
 * @since 3.2.0
 * @experimental
 * @category Testing and Comparison Operations
 * @template TGuard The type of the guard.
 * @param guard The guard for the number or boolean.
 * @returns The guard.
 * @see withConversion
 * @example
 * ```ts
 * import { clean, fromText, isBoolean, isNumber } from '@openinf/util-core';
 *
 * clean(fromText(isNumber), '12.5'); // ↪ { value: 12.5 }
 *
 * clean(fromText(isBoolean), 'false'); // ↪ { value: false }
 *
 * clean(fromText(isNumber), '').issues?.length; // ↪ 1
 * ```
 */
export function fromText<
  TGuard extends Guard<boolean | number | null | undefined>,
>(guard: TGuard): TGuard {
  return withConversion(guard, (value) => {
    if (typeof value !== 'string') return value;
    const text = value.trim();
    const lower = text.toLowerCase();
    if (lower === 'true' || lower === 'false') return lower === 'true';
    return decimal.test(text) ? Number(text) : value;
  });
}
