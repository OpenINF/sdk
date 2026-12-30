// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeScript Compiler

import { hasOwn } from '../guards/has-own';

/**
 * Gets the value of an owned property of an object.
 * @since 3.0.0
 * @category Fundamental Objects
 * @param obj An object.
 * @param key A property key name.
 * @returns The value of an owned property in an object.
 * @example
 * ```ts
 * import { getProperty } from '@openinf/util-object';
 *
 * const config: Record<string, string> = { mode: 'strict' };
 *
 * getProperty(config, 'mode'); // ↪ 'strict'
 * getProperty(config, 'toString'); // ↪ undefined
 * ```
 */
export function getProperty<T extends object, K extends keyof T>(
  obj: T,
  key: K
): T[K] | undefined;
export function getProperty<P extends PropertyKey, T>(
  obj: Record<P, T>,
  key: P
): T | undefined;
export function getProperty<P extends PropertyKey, T>(
  obj: Record<P, T>,
  key: P
): T | undefined {
  return hasOwn(obj, key) ? obj[key] : undefined;
}
