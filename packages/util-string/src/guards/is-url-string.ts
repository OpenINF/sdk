// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '@openinf/util-core';

/**
 * A string that is a complete URL.
 * @since 3.0.0
 * @category Hosts and Implementations
 */
export type URLString = Tagged<string, '__URLString__'>;

/**
 * Detects whether `value` is a string that is a complete
 * [URL](https://url.spec.whatwg.org/), one that `new URL` accepts without a
 * base. A path such as `/about` is not complete.
 *
 * Any scheme passes, `javascript:` and `file:` among them, so check the
 * protocol before opening or fetching a URL that someone else supplied.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @param value The value to identify.
 * @returns `true` if `value` is a URL string; else, `false`.
 * @example
 * ```ts
 * import { isURLString } from '@openinf/util-string';
 *
 * isURLString('https://open.inf.is/docs'); // ↪ true
 *
 * isURLString('/docs'); // ↪ false
 *
 * isURLString('open.inf.is'); // ↪ false
 * ```
 */
export function isURLString(value: unknown): value is URLString {
  if (typeof value !== 'string') return false;
  try {
    return Boolean(new URL(value));
  } catch {
    return false;
  }
}
isURLString.expectation = 'be a URL string';
isURLString.jsonSchema = { type: 'string' };
