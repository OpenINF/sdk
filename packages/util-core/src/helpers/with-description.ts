// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { JsonSchema, Validator } from '../types';

/**
 * Adds a description of the value to a guard. It ends up in the JSON Schema that
 * {@link toStandardSchema} makes, where a language model reads it to find out
 * how to fill in the input of a tool. What the guard accepts stays the same, and
 * so does what an error says.
 * @since 3.1.0
 * @category Testing and Comparison Operations
 * @param guard The guard.
 * @param description The description.
 * @returns A guard for the same values.
 * @example
 * ```ts
 * import {
 *   hasInterface,
 *   isString,
 *   toStandardSchema,
 *   withDescription,
 * } from '@openinf/util-core';
 *
 * const isForecastQuery = hasInterface<{ city: string }>('ForecastQuery', {
 *   city: withDescription(isString, 'The city, in English'),
 * });
 *
 * isForecastQuery({ city: 'Oslo' }); // ↪ true
 *
 * toStandardSchema(isForecastQuery)['~standard'].jsonSchema.input({
 *   target: 'draft-2020-12',
 * })['properties']; // ↪ { city: { type: 'string', description: 'The city, in English' } }
 * ```
 */
export function withDescription<TGuard extends Validator>(
  guard: TGuard,
  description: string
): TGuard {
  const described = (value: unknown): boolean => guard(value);
  // Whatever else there is to the guard, such as that a property may be left out.
  return Object.assign(described, guard, {
    jsonSchema: (of: (validator: Validator) => JsonSchema): JsonSchema => ({
      ...of(guard),
      description,
    }),
  });
}
