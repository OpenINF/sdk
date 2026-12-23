// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as an
 * [`ArrayBufferView`](https://developer.mozilla.org/en-US/docs/Web/API/ArrayBufferView),
 * which is a helper type representing `DataView` or any of the following
 * JavaScript [**TypedArray**](https://mdn.io/Global_Objects/TypedArray) types:
 *
 * - [`Int8Array`](https://mdn.io/Global_Objects/Int8Array)
 * - [`Uint8Array`](https://mdn.io/Global_Objects/Uint8Array)
 * - [`Uint8ClampedArray`](https://mdn.io/Global_Objects/Uint8ClampedArray)
 * - [`Int16Array`](https://mdn.io/Global_Objects/Int16Array)
 * - [`Uint16Array`](https://mdn.io/Global_Objects/Uint16Array)
 * - [`Int32Array`](https://mdn.io/Global_Objects/Int32Array)
 * - [`Uint32Array`](https://mdn.io/Global_Objects/Uint32Array)
 * - [`BigInt64Array`](https://mdn.io/Global_Objects/BigInt64Array)
 * - [`BigUint64Array`](https://mdn.io/Global_Objects/BigUint64Array)
 * - [`Float16Array`](https://mdn.io/Global_Objects/Float16Array)
 * - [`Float32Array`](https://mdn.io/Global_Objects/Float32Array)
 * - [`Float64Array`](https://mdn.io/Global_Objects/Float64Array)
 * @since 2.0.0
 * @category Structured Data
 * @param value The value to identify.
 * @returns `true` if `value` is an `ArrayBufferView`; else, `false`.
 * @example
 * ```ts
 * import type { Guard } from '@openinf/util-core';

import { isArrayBufferView } from '@openinf/util-types';
 *
 * isArrayBufferView(new DataView(new ArrayBuffer(16))); // ↪ true
 *
 * isArrayBufferView(new BigUint64Array()); // ↪ true
 * ```
 */
export function isArrayBufferView(value: unknown): value is ArrayBufferView {
  return ArrayBuffer.isView(value);
}
(isArrayBufferView as Guard).expectation = 'be a DataView or typed array';
