// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

import { _hostObjectCheck } from '../_internal/_host-object-check';
import type { HostInstance } from '../types';

const check = _hostObjectCheck('Blob', 'size', 'get');

/**
 * Detects whether `value` is a [`Blob`](https://mdn.io/API/Blob). A `File` is one too.
 *
 * What only the constructor can give an object is looked for, so a look-alike is
 * refused. Where the host has no `Blob`, nothing passes.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @param value The value to identify.
 * @returns `true` if `value` is a Blob object; else, `false`.
 * @example
 * ```ts
 * import { isBlob } from '@openinf/util-types';
 *
 * isBlob(new Blob(['a'])); // ↪ true
 *
 * isBlob({}); // ↪ false
 * ```
 */
export function isBlob(value: unknown): value is HostInstance<'Blob'> {
  return check(value);
}
(isBlob as Guard).expectation = 'be a Blob object';
