// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { AnyFunction } from '@openinf/util-core';

/**
 * Walks up `obj`'s prototype chain and returns the first named constructor
 * function found.
 * @since 3.0.0
 * @category Fundamental Objects
 * @param obj The object to inspect.
 * @returns The constructor function, or `null` if none was found.
 * @example
 * ```ts
 * import { getConstructorOf } from '@openinf/util-object';
 *
 * class Point {}
 *
 * getConstructorOf(new Point())?.name; // ↪ 'Point'
 * getConstructorOf(Object.create(null)); // ↪ null
 * ```
 */
export function getConstructorOf(obj: unknown): AnyFunction | null {
  let current: unknown = obj;
  while (current !== null && current !== undefined) {
    const descriptor = Object.getOwnPropertyDescriptor(current, 'constructor');
    const value = descriptor?.value as unknown;
    if (typeof value === 'function' && value.name !== '') {
      return value as AnyFunction;
    }

    current = Object.getPrototypeOf(current) as unknown;
  }

  return null;
}
