// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

import { _hostObjectCheck } from '../_internal/_host-object-check';
import type { HostInstance } from '../types';

const check = _hostObjectCheck('FormData', 'has', 'value');

/**
 * Detects whether `value` is a [`FormData`](https://mdn.io/API/FormData).
 *
 * What only the constructor can give an object is looked for, so a look-alike is
 * refused. Where the host has no `FormData`, nothing passes.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @param value The value to identify.
 * @returns `true` if `value` is a FormData object; else, `false`.
 * @example
 * ```ts
 * import { isFormData } from '@openinf/util-types';
 *
 * isFormData(new FormData()); // ↪ true
 *
 * isFormData({}); // ↪ false
 * ```
 */
export function isFormData(value: unknown): value is HostInstance<'FormData'> {
  return check(value);
}
(isFormData as Guard).expectation = 'be a FormData object';
