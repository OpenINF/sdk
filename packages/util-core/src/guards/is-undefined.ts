// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * Detects whether `value` is
 * [`undefined`](https://mdn.io/Global_Objects/undefined).
 * @since 3.0.0
 * @category Data Types and Values
 * @param value The value to identify.
 * @returns `true` if `value` is `undefined`; else, `false`.
 * @example
 * ```ts
 * import { isUndefined } from '@openinf/util-core';
 *
 * isUndefined(void 0); // ↪ true
 *
 * isUndefined(undefined); // ↪ true
 *
 * isUndefined(null); // ↪ false
 * ```
 */
export function isUndefined(value: unknown): value is undefined {
  return value === void 0;
}
isUndefined.expectation = 'be undefined';
// Nothing in JSON is `undefined`.
isUndefined.jsonSchema = { not: {} };
