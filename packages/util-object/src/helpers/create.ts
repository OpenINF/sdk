// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { _StringKeyed } from '../_internal/_string-keyed';
import { deepAssign } from './deep-assign';

/**
 * Creates an object that inherits from the `prototype` object. If a
 * `properties` object is given, its own enumerable string keyed properties
 * are copied onto the created object as {@link deepAssign} copies them:
 * nested plain objects and arrays are copied rather than shared, and the keys
 * `__proto__`, `constructor` and `prototype` are skipped.
 * @since 3.0.0
 * @category Fundamental Objects
 * @param prototype The object to inherit from.
 * @param [properties] The properties to assign to the object.
 * @returns Returns the new object.
 * @example
 * ```ts
 * import { create } from '@openinf/util-object';
 *
 * const base = { greet: () => 'hi' };
 * const made = create(base, { name: 'Ada' });
 *
 * Object.getPrototypeOf(made) === base; // ↪ true
 * made['name']; // ↪ 'Ada'
 * ```
 */
export function create(
  prototype: null | undefined | object,
  properties?: null | _StringKeyed
): Record<string, unknown> {
  const result = Object.create(prototype ?? null) as Record<string, unknown>;
  return properties ? deepAssign(result, properties) : result;
}
