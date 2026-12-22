// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield.

import type { Guard, Validator } from '@openinf/util-core';
import { isObjectLike } from '@openinf/util-core';

/**
 * Extract an object of types from an object of guards.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 */
export type ExtractProperties<T extends PropertyValidators> = {
  [TP in keyof T]: T[TP] extends Guard<infer U> ? U : unknown;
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
 * matching the specified property validators.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param validators The property validators.
 * @returns The guard.
 * @example
 * ```ts
 * import { hasProperties } from '@openinf/util-object';
 * import { isNumber, isString } from '@openinf/util-core';
 *
 * const isPoint = hasProperties({ x: isNumber, y: isNumber });
 *
 * isPoint({ x: 1, y: 2 }); // ↪ true
 * isPoint({ x: 1, y: '2' }); // ↪ false
 * hasProperties({ name: isString })({ name: 'Ada', age: 36 }); // ↪ true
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
      if (!(key in record)) return false;

      // key comes from Reflect.ownKeys(validators), so it is guaranteed present.
      // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
      return validatorRecord[key]!(record[key]);
    });
  };
  (guard as Guard).expectation = 'have specified properties';

  return guard;
}
