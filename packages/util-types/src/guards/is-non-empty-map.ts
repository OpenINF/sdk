// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard, Tagged } from '@openinf/util-core';

import { _sizeOf } from '../_internal/_size-of';
import { isMap } from './is-map';

const size = _sizeOf(Map);

/**
 * A `Map` with at least one entry.
 * @since 3.0.0
 * @category Keyed Collections
 */
export type NonEmptyMap = Tagged<Map<unknown, unknown>, '__NonEmptyMap__'>;

/**
 * Detects whether `value` is a [`Map`](https://mdn.io/Global_Objects/Map) with
 * at least one entry in it.
 *
 * The size is read from the internal slot, whatever the value says it is.
 * @since 3.0.0
 * @category Keyed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a non-empty Map; else, `false`.
 * @example
 * ```ts
 * import { isNonEmptyMap } from '@openinf/util-types';
 *
 * isNonEmptyMap(new Map([['a', 1]])); // ↪ true
 *
 * isNonEmptyMap(new Map()); // ↪ false
 * ```
 */
export function isNonEmptyMap(value: unknown): value is NonEmptyMap {
  return isMap(value) && size(value) > 0;
}
(isNonEmptyMap as Guard).expectation = 'be a non-empty Map';
