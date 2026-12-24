// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hostCheck, type Guard } from '@openinf/util-core';

const hostIsExternal = _hostCheck('isExternal');

/**
 * Detects whether `value` is a native `External` value.
 *
 * An `External` value wraps a native pointer that an addon hands to JavaScript,
 * and the language has no way to recognize one. This asks the host, and is
 * always `false` where there is no `node:util`, as in a browser.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @param value The value to identify.
 * @returns `true` if `value` is an `External` value; else, `false`.
 * @example
 * ```ts
 * import { isExternal } from '@openinf/util-types';
 *
 * isExternal({}); // ↪ false
 * ```
 */
export function isExternal(value: unknown): boolean {
  return hostIsExternal?.(value) ?? false;
}
(isExternal as Guard).expectation = 'be a native External value';
