// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

import { _hostObjectCheck } from '../_internal/_host-object-check';
import type { HostInstance } from '../types';

const check = _hostObjectCheck('HTMLElement', 'title', 'get');

/**
 * Detects whether `value` is an
 * [`HTMLElement`](https://mdn.io/API/HTMLElement), in this document or that of a
 * frame.
 *
 * What only the browser can give an object is looked for, so a look-alike is
 * refused. Where the host has no `HTMLElement`, as in Node.js, nothing passes.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @param value The value to identify.
 * @returns `true` if `value` is an HTMLElement object; else, `false`.
 * @example
 * ```ts
 * import { isHTMLElement } from '@openinf/util-types';
 *
 * isHTMLElement({ nodeType: 1 }); // ↪ false
 * ```
 */
export function isHTMLElement(
  value: unknown
): value is HostInstance<'HTMLElement'> {
  return check(value);
}
(isHTMLElement as Guard).expectation = 'be an HTMLElement object';
