// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _typedArrayName, type Guard } from '@openinf/util-core';

// oxlint-disable-next-line typescript/unbound-method -- it does not read `this`.
const { isView } = ArrayBuffer;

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
  return isView(value) && _typedArrayName(value) === undefined;
}
(isDataView as Guard).expectation = 'be a DataView object';
