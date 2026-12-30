// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeScript Compiler. Copyright Microsoft. All rights reserved.

import type { _StringKeyed } from '../_internal/_string-keyed';
import { hasOwn } from '../guards/has-own';
import type { MapLike } from '../types';

/**
 * Gets the owned, enumerable property keys of a map-like.
 * @since 3.0.0
 * @category Fundamental Objects
 * @param map A map-like object to query.
 * @returns A list of keys.
 * @example
 * ```ts
 * import { getOwnKeys } from '@openinf/util-object';
 *
 * const child = Object.assign(Object.create({ inherited: 1 }), { own: 2 });
 *
 * getOwnKeys(child); // ↪ ['own']
 * ```
 */
export function getOwnKeys<T>(map: MapLike<T>): string[];
export function getOwnKeys(map: _StringKeyed): string[];
export function getOwnKeys(map: object): string[] {
  const keys: string[] = [];

  for (const key in map) {
    if (hasOwn(map, key)) {
      keys.push(key);
    }
  }

  return keys;
}
