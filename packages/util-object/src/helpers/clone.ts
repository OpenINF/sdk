// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _isUnsafeKey } from '../_internal/_is-unsafe-key';
import { hasOwn } from '../guards/has-own';

/**
 * Shallowly clones an object's own enumerable string-keyed properties into a
 * plain object. The keys `__proto__`, `constructor` and `prototype` are
 * skipped, since writing them could reach a prototype.
 * @since 3.0.0
 * @category Fundamental Objects
 * @param object The object to clone.
 * @returns The clone.
 * @example
 * ```ts
 * import { clone } from '@openinf/util-object';
 *
 * const settings = { theme: 'dark', size: 12 };
 * const copy = clone(settings);
 *
 * copy === settings; // ↪ false
 * copy.theme; // ↪ 'dark'
 * ```
 */
export function clone<T extends object>(object: T): T {
  const result: Record<string, unknown> = {};
  for (const id in object) {
    if (hasOwn(object, id) && !_isUnsafeKey(id)) {
      result[id] = object[id];
    }
  }
  return result as T;
}
