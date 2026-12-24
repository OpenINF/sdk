// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

import { _hostObjectCheck } from '../_internal/_host-object-check';
import type { HostInstance } from '../types';

const check = _hostObjectCheck('URLSearchParams', 'has', 'value');

/**
 * Detects whether `value` is a [`URLSearchParams`](https://mdn.io/API/URLSearchParams).
 *
 * What only the constructor can give an object is looked for, so a look-alike is
 * refused. Where the host has no `URLSearchParams`, nothing passes.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @param value The value to identify.
 * @returns `true` if `value` is a URLSearchParams object; else, `false`.
 * @example
 * ```ts
 * import { isURLSearchParams } from '@openinf/util-types';
 *
 * isURLSearchParams(new URLSearchParams('a=1')); // ↪ true
 *
 * isURLSearchParams({}); // ↪ false
 * ```
 */
export function isURLSearchParams(
  value: unknown
): value is HostInstance<'URLSearchParams'> {
  return check(value);
}
(isURLSearchParams as Guard).expectation = 'be a URLSearchParams object';
