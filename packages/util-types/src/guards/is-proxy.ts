// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hostCheck, type Guard } from '@openinf/util-core';

const { isArray } = Array;
const hostIsProxy = _hostCheck('isProxy');

/**
 * Detects whether `value` is a
 * [`Proxy`](https://mdn.io/Global_Objects/Proxy) instance.
 *
 * The language gives no way to ask, so this asks the host: Node.js, Deno and Bun
 * can tell any proxy apart, and no trap runs. Where there is no `node:util`, as
 * in a browser, only a revoked proxy is detected, or one wrapping a revoked
 * proxy, so `false` does not establish there that a value is not a proxy.
 * @since 3.0.0
 * @category Reflection
 * @param value The value to identify.
 * @returns `true` if `value` is detected to be a proxy; otherwise, `false`.
 * @example
 * ```ts
 * import { isProxy } from '@openinf/util-types';
 *
 * isProxy(new Proxy([], {})); // ↪ true
 * isProxy([]); // ↪ false
 * ```
 */
export function isProxy(value: unknown): boolean {
  if (hostIsProxy !== undefined) return hostIsProxy(value);
  try {
    isArray(value);
    return false;
  } catch {
    return true;
  }
}
(isProxy as Guard).expectation = 'be a Proxy';
