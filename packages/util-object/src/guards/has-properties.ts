// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield.

import type { Guard, OptionalGuard, Validator } from '@openinf/util-core';
import {
  _inside,
  _isPlainObject,
  _objectSchema,
  isObjectLike,
  type Composite,
} from '@openinf/util-core';

/**
 * Extract an object of types from an object of guards. A property that its guard
 * lets be left out includes `undefined`, which is what reading it gives.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 */
export type ExtractProperties<T extends PropertyValidators> = {
  [TP in keyof T]: T[TP] extends Guard<infer U>
    ? | U
      // In a union of guards, one that lets it be left out is enough.
      | ([Extract<T[TP], Pick<OptionalGuard, 'isOptional'>>] extends [never]
          ? never
          : undefined)
    : unknown;
};

/**
 * A collection of property validators.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 */
export interface PropertyValidators {
  [key: string]: Validator;
  [key: symbol]: Validator;
}

/**
 * Creates a guard that detects whether a value is an object with properties
 * matching the specified property validators. Every one of them must be present,
 * except one whose guard comes from `optional`, which reads as `undefined` when
 * it is missing.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param validators The property validators.
 * @returns The guard.
 * @example
 * ```ts
 * import { hasProperties } from '@openinf/util-object';
 * import { isNumber, isString, optional } from '@openinf/util-core';
 *
 * const isPoint = hasProperties({ x: isNumber, y: isNumber });
 *
 * isPoint({ x: 1, y: 2 }); // ↪ true
 * isPoint({ x: 1, y: '2' }); // ↪ false
 * hasProperties({ name: isString })({ name: 'Ada', age: 36 }); // ↪ true
 * hasProperties({ name: optional(isString) })({ age: 36 }); // ↪ true
 * ```
 */
export function hasProperties<T extends PropertyValidators>(
  validators: T
): Guard<ExtractProperties<T>> {
  const guard = (value: unknown): value is ExtractProperties<T> => {
    if (!isObjectLike(value)) return false;

    const record = value as Record<PropertyKey, unknown>;
    const validatorRecord = validators as Record<PropertyKey, Validator>;
    return Reflect.ownKeys(validators).every((key) => {
      // key comes from Reflect.ownKeys(validators), so it is guaranteed present.
      // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
      const validator = validatorRecord[key]!;
      return key in record
        ? validator(record[key])
        : (validator as Partial<OptionalGuard>).isOptional === true;
    });
  };
  (guard as Guard).expectation = 'have specified properties';
  (guard as Guard).jsonSchema = (of) =>
    _objectSchema(
      Reflect.ownKeys(validators).map((key) => [
        key,
        // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- As above.
        (validators as Record<PropertyKey, Validator>)[key]!,
      ]),
      of
    );
  (guard as Composite)[_inside] = (value) =>
    _isPlainObject(value)
      ? {
          keys: Reflect.ownKeys(validators).map((key) => [
            key,
            // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- As above.
            (validators as Record<PropertyKey, Validator>)[key]!,
          ]),
        }
      : undefined;

  return guard;
}
