// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

import { _hostObjectCheck } from '../_internal/_host-object-check';
import type { HostInstance } from '../types';

const check = _hostObjectCheck('URL', 'href', 'get');

/**
 * Detects whether `value` is a [`URL`](https://mdn.io/API/URL) object. For a string, use
 * {@link @openinf/util-string!isURLString | isURLString}.
 *
 * What only the constructor can give an object is looked for, so a look-alike is
 * refused. Where the host has no `URL`, nothing passes.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @param value The value to identify.
 * @returns `true` if `value` is a URL object; else, `false`.
 * @example
 * ```ts
 * import { isURL } from '@openinf/util-types';
 *
 * isURL(new URL('https://open.inf.is')); // ↪ true
 *
 * isURL({}); // ↪ false
 * ```
 */
export function isURL(value: unknown): value is HostInstance<'URL'> {
  return check(value);
}
(isURL as Guard).expectation = 'be a URL object';
