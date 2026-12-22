// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * A function that decides whether two values are equal.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 */
export type EqualityComparer<T> = (a: T, b: T) => boolean;

/**
 * Matches any [typed array](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/TypedArray), like `Uint8Array` or `Float64Array`.
 * @since 3.0.0
 * @category Indexed Collections
 */
export type TypedArray =
  | Int8Array
  | Uint8Array
  | Uint8ClampedArray
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array
  // oxlint-disable-next-line typescript/no-redundant-type-constituents -- oxlint-tsgolint does not know the ES2025 Float16Array; tsc does, and compiles this union.
  | Float16Array
  | Float32Array
  | Float64Array
  | BigInt64Array
  | BigUint64Array;
