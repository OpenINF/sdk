// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard, Tagged } from '@openinf/util-core';

import { _sizeOf } from '../_internal/_size-of';
import { isMap } from './is-map';

const size = _sizeOf(Map);

/**
 * A `Map` with no entry.
 * @since 3.0.0
 * @category Keyed Collections
 */
export type EmptyMap = Tagged<Map<unknown, unknown>, '__EmptyMap__'>;

/**
 * Detects whether `value` is a [`Map`](https://mdn.io/Global_Objects/Map) with
 * no entry in it.
 *
 * The size is read from the internal slot, whatever the value says it is.
 * @since 3.0.0
 * @category Keyed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is an empty Map; else, `false`.
 * @example
 * ```ts
 * import { isEmptyMap } from '@openinf/util-types';
 *
 * isEmptyMap(new Map([['a', 1]])); // ↪ false
 *
 * isEmptyMap(new Map()); // ↪ true
 * ```
 */
export function isEmptyMap(value: unknown): value is EmptyMap {
  return isMap(value) && size(value) === 0;
}
(isEmptyMap as Guard).expectation = 'be an empty Map';
