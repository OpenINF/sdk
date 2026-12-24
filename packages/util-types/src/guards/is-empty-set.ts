// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard, Tagged } from '@openinf/util-core';

import { _sizeOf } from '../_internal/_size-of';
import { isSet } from './is-set';

const size = _sizeOf(Set);

/**
 * A `Set` with no entry.
 * @since 3.0.0
 * @category Keyed Collections
 */
export type EmptySet = Tagged<Set<unknown>, '__EmptySet__'>;

/**
 * Detects whether `value` is a [`Set`](https://mdn.io/Global_Objects/Set) with
 * no entry in it.
 *
 * The size is read from the internal slot, whatever the value says it is.
 * @since 3.0.0
 * @category Keyed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is an empty Set; else, `false`.
 * @example
 * ```ts
 * import { isEmptySet } from '@openinf/util-types';
 *
 * isEmptySet(new Set(['a'])); // ↪ false
 *
 * isEmptySet(new Set()); // ↪ true
 * ```
 */
export function isEmptySet(value: unknown): value is EmptySet {
  return isSet(value) && size(value) === 0;
}
(isEmptySet as Guard).expectation = 'be an empty Set';
