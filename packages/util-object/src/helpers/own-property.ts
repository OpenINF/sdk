// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { hasOwn } from '../guards/has-own';

/**
 * Gets `map[key]` if `key` is an own property of `map`.
 * @since 1.0.0
 * @category Fundamental Objects
 * @param map A map-like.
 * @param key A property key.
 * @returns `map[key]` if `key` is an own property of `map` (is not
 * inherited); otherwise, `undefined`.
 * @example
 * ```ts
 * import { ownProperty } from '@openinf/util-object';
 *
 * const headers: Record<string, string> = { accept: 'text/html' };
 *
 * ownProperty(headers, 'accept'); // ↪ 'text/html'
 * ownProperty(headers, 'constructor'); // ↪ undefined
 * ```
 */
export function ownProperty<T extends object, K extends keyof T>(
  map: T,
  key: K
): T[K] | undefined;
export function ownProperty<P extends PropertyKey, T>(
  map: Record<P, T>,
  key: P
): T | undefined;
export function ownProperty<P extends PropertyKey, T>(
  map: Record<P, T>,
  key: P
): T | undefined {
  return hasOwn(map, key) ? map[key] : undefined;
}
