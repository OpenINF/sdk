// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _convert, type Composite } from '../_internal/_parts';
import type { Validator } from '../types';

/**
 * Creates a guard that has {@link clean} convert a value it would refuse. The
 * guard accepts what the other one does, and nothing that still has to be
 * converted.
 *
 * What the guard already accepts is not converted: for text without spaces
 * around it, the guard has to refuse them, as in the second example.
 * @since 3.2.0
 * @experimental
 * @category Testing and Comparison Operations
 * @template TGuard The type of the guard.
 * @param guard The guard for the converted value.
 * @param convert Gives the converted value. When it throws, the value stays as it
 * was, and is reported as wrong. It is not called where there is no value.
 * @returns The guard.
 * @see fromText
 * @example
 * ```ts
 * import {
 *   clean,
 *   isArrayOf,
 *   isString,
 *   withConversion,
 * } from '@openinf/util-core';
 *
 * const isTags = withConversion(isArrayOf(isString), (value) =>
 *   String(value).split(',')
 * );
 *
 * clean(isTags, 'red,round'); // ↪ { value: ['red', 'round'] }
 *
 * isTags('red,round'); // ↪ false
 * ```
 * @example
 * ```ts
 * import { clean, isString, withConversion } from '@openinf/util-core';
 *
 * const isTrimmed = withConversion(
 *   (value: unknown): value is string =>
 *     isString(value) && value === value.trim(),
 *   (value) => String(value).trim()
 * );
 *
 * clean(isTrimmed, ' Ada '); // ↪ { value: 'Ada' }
 * ```
 */
export function withConversion<TGuard extends Validator>(
  guard: TGuard,
  convert: (value: unknown) => unknown
): TGuard {
  const inner = (guard as Composite)[_convert];
  const convertible = (value: unknown): boolean => guard(value);
  return Object.assign(convertible, guard, {
    [_convert]: (value: unknown): unknown => {
      if (guard(value)) return value;
      let converted = value;
      if (value !== undefined) {
        try {
          converted = convert(value);
        } catch {
          // What is wrong with it is up to the guard to say.
        }
      }
      return inner === undefined ? converted : inner(converted);
    },
  });
}
