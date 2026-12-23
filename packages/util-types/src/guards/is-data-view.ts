// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _tagTester, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as a
 * [`DataView`](https://mdn.io/Global_Objects/DataView).
 * @since 2.0.0
 * @category Structured Data
 * @param value The value to identify.
 * @returns `true` if `value` is a `DataView`; else, `false`.
 * @example
 * ```ts
 * import { isDataView } from '@openinf/util-types';
 *
 * isDataView(new DataView(new ArrayBuffer(16))); // ↪ true
 *
 * isDataView([]); // ↪ false
 * ```
 */
export function isDataView(value: unknown): value is DataView {
  return isObjectLike(value) && _tagTester('DataView')(value);
}
(isDataView as Guard).expectation = 'be a DataView object';
