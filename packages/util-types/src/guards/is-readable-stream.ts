// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

import { _hostObjectCheck } from '../_internal/_host-object-check';
import type { HostInstance } from '../types';

const check = _hostObjectCheck('ReadableStream', 'locked', 'get');

/**
 * Detects whether `value` is a web [`ReadableStream`](https://mdn.io/API/ReadableStream), such as the body of a
 * `Response`. A stream of Node.js's own `node:stream` is not.
 *
 * What only the constructor can give an object is looked for, so a look-alike is
 * refused. Where the host has no `ReadableStream`, nothing passes.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @param value The value to identify.
 * @returns `true` if `value` is a ReadableStream object; else, `false`.
 * @example
 * ```ts
 * import { isReadableStream } from '@openinf/util-types';
 *
 * isReadableStream(new ReadableStream()); // ↪ true
 *
 * isReadableStream({}); // ↪ false
 * ```
 */
export function isReadableStream(
  value: unknown
): value is HostInstance<'ReadableStream'> {
  return check(value);
}
(isReadableStream as Guard).expectation = 'be a ReadableStream object';
