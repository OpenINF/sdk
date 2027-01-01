// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _expectationOf } from '../_internal/_expectation-of';
import { _isPlainObject } from '../_internal/_is-plain-object';
import { _inside, _parts, type Composite } from '../_internal/_parts';
import type { Guard } from '../types';

/**
 * Creates a guard that tests if a value is a plain object used as a dictionary:
 * every enumerable property of its own, whatever the key, has a value that
 * satisfies another guard. Properties with a symbol key are not checked.
 * @since 3.0.0
 * @category Fundamental Objects
 * @param guard The guard for each value.
 * @returns The guard.
 * @example
 * ```ts
 * import { isNumber, isRecordOf } from '@openinf/util-core';
 *
 * const isScores = isRecordOf(isNumber);
 *
 * isScores({ ada: 3, grace: 5 }); // ↪ true
 *
 * isScores({ ada: 'three' }); // ↪ false
 *
 * isScores([3, 5]); // ↪ false
 * ```
 */
export function isRecordOf<T>(guard: Guard<T>): Guard<Record<string, T>> {
  const isRecord: Guard<Record<string, T>> = (
    value: unknown
  ): value is Record<string, T> =>
    _isPlainObject(value) && Object.values(value).every((item) => guard(item));
  isRecord.expectation = () =>
    `be a plain object whose every value is to ${_expectationOf(guard)}`;
  isRecord.jsonSchema = (of) => ({
    type: 'object',
    additionalProperties: of(guard),
  });
  (isRecord as Composite)[_parts] = (value) =>
    _isPlainObject(value)
      ? Object.entries(value).map(([key, item]) => ({
          key,
          validator: guard,
          value: item,
        }))
      : [];
  (isRecord as Composite)[_inside] = (value) =>
    _isPlainObject(value)
      ? { keys: Object.keys(value).map((key) => [key, guard]) }
      : undefined;
  return isRecord;
}
