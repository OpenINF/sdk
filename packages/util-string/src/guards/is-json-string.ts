// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Tagged } from '@openinf/util-core';

/**
 * A string that `JSON.parse` can read.
 * @since 3.0.0
 * @category Structured Data
 */
export type JSONString = Tagged<string, '__JSONString__'>;

/**
 * Detects whether `value` is a string that `JSON.parse` can read.
 *
 * Any JSON text passes, not only an object: `1`, `null` and `"a"` do too.
 * @since 3.0.0
 * @category Structured Data
 * @param value The value to identify.
 * @returns `true` if `value` is a JSON string; else, `false`.
 * @example
 * ```ts
 * import { isJSONString } from '@openinf/util-string';
 *
 * isJSONString('{"a":1}'); // ↪ true
 *
 * isJSONString('{a:1}'); // ↪ false
 *
 * isJSONString(''); // ↪ false
 * ```
 */
export function isJSONString(value: unknown): value is JSONString {
  if (typeof value !== 'string') return false;
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}
isJSONString.expectation = 'be a JSON string';
isJSONString.jsonSchema = {
  type: 'string',
  contentMediaType: 'application/json',
};
