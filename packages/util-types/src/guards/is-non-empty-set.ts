// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard, Tagged } from '@openinf/util-core';

import { _sizeOf } from '../_internal/_size-of';
import { isSet } from './is-set';

const size = _sizeOf(Set);

/**
 * A `Set` with at least one entry.
 * @since 3.0.0
 * @category Keyed Collections
 */
export type NonEmptySet = Tagged<Set<unknown>, '__NonEmptySet__'>;

/**
 * Detects whether `value` is a [`Set`](https://mdn.io/Global_Objects/Set) with
 * at least one entry in it.
 *
 * The size is read from the internal slot, whatever the value says it is.
 * @since 3.0.0
 * @category Keyed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a non-empty Set; else, `false`.
 * @example
 * ```ts
 * import { isNonEmptySet } from '@openinf/util-types';
 *
 * isNonEmptySet(new Set(['a'])); // ↪ true
 *
 * isNonEmptySet(new Set()); // ↪ false
 * ```
 */
export function isNonEmptySet(value: unknown): value is NonEmptySet {
  return isSet(value) && size(value) > 0;
}
(isNonEmptySet as Guard).expectation = 'be a non-empty Set';
