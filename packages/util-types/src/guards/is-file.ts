// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

import { _hostObjectCheck } from '../_internal/_host-object-check';
import type { HostInstance } from '../types';

const check = _hostObjectCheck('File', 'lastModified', 'get');

/**
 * Detects whether `value` is a [`File`](https://mdn.io/API/File), such as one from a file input or a form.
 *
 * What only the constructor can give an object is looked for, so a look-alike is
 * refused. Where the host has no `File`, nothing passes.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @param value The value to identify.
 * @returns `true` if `value` is a File object; else, `false`.
 * @example
 * ```ts
 * import { isFile } from '@openinf/util-types';
 *
 * isFile(new File(['a'], 'a.txt')); // ↪ true
 *
 * isFile({}); // ↪ false
 * ```
 */
export function isFile(value: unknown): value is HostInstance<'File'> {
  return check(value);
}
(isFile as Guard).expectation = 'be a File object';
