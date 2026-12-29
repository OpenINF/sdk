// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { JsonSchema, OptionalGuard, Validator } from '../types';

/**
 * The JSON Schema of an object, for a guard that checks its properties.
 * @private
 * @param validators The validator for each property.
 * @param of Gives the JSON Schema of a validator.
 * @returns The JSON Schema.
 */
export function _objectSchema(
  validators: readonly (readonly [PropertyKey, Validator])[],
  of: (validator: Validator, key: PropertyKey) => JsonSchema
): JsonSchema {
  // Every object has some properties without holding them, such as `toString`.
  const inherited: Record<PropertyKey, unknown> = {};
  const required = validators
    .filter(
      ([key, validator]) =>
        !(validator as Partial<OptionalGuard>).isOptional &&
        !(key in inherited && validator(inherited[key]))
    )
    .map(([key]) => key);
  return {
    type: 'object',
    properties: Object.fromEntries(
      validators.map(([key, validator]) => [key, of(validator, key)])
    ),
    // OpenAPI, for one, does not take an empty list.
    ...(required.length > 0 && { required }),
  };
}
