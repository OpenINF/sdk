// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

import { _hostObjectCheck } from '../_internal/_host-object-check';
import type { HostInstance } from '../types';

const check = _hostObjectCheck('WritableStream', 'locked', 'get');

/**
 * Detects whether `value` is a web [`WritableStream`](https://mdn.io/API/WritableStream). A stream of Node.js's
 * own `node:stream` is not.
 *
 * What only the constructor can give an object is looked for, so a look-alike is
 * refused. Where the host has no `WritableStream`, nothing passes.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @param value The value to identify.
 * @returns `true` if `value` is a WritableStream object; else, `false`.
 * @example
 * ```ts
 * import { isWritableStream } from '@openinf/util-types';
 *
 * isWritableStream(new WritableStream()); // ↪ true
 *
 * isWritableStream({}); // ↪ false
 * ```
 */
export function isWritableStream(
  value: unknown
): value is HostInstance<'WritableStream'> {
  return check(value);
}
(isWritableStream as Guard).expectation = 'be a WritableStream object';
