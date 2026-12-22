// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _isUnsafeKey } from '../_internal/_is-unsafe-key';

/**
 * Creates an object with the given properties removed. Only own enumerable
 * string-keyed properties are kept; symbol keys and the keys `__proto__`,
 * `constructor` and `prototype` are always left out.
 * @since 1.0.0
 * @category Fundamental Objects
 * @param obj An object to remove properties from.
 * @param props A list of properties to remove from the Object.
 * @returns An object with the given properties removed.
 * @example
 * ```ts
 * import { omit } from '@openinf/util-object';
 *
 * const user = { name: 'Ada', password: 'hunter2' };
 *
 * Object.keys(omit(user, ['password'])); // ↪ ['name']
 * ```
 */
export function omit<T>(
  obj: Record<string, T>,
  props: string[]
): Record<string, T> {
  // Built once. Scanning `props` per key would make this O(keys x props).
  const omitted = new Set(props);
  return Object.keys(obj).reduce((acc: Record<string, T>, key) => {
    if (!omitted.has(key) && !_isUnsafeKey(key)) {
      // key comes from Object.keys(obj), so obj[key] is guaranteed present.
      acc[key] = obj[key]!;
    }
    return acc;
  }, {});
}
