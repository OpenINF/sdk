// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Re-exported rather than redefined: these live in @openinf/util-core, the
// dependency-free foundation this package already depends on. Keeping one
// definition means the packages cannot drift apart.
export type {
  AnyConstructor,
  AnyFunction,
  HasExpectation,
  Validator,
  Guard,
  Equatable,
  Comparable,
  ComparisonResult,
  Narrowable,
  Tag,
  Tagged,
  Arrayish,
} from '@openinf/util-core';

/**
 * An object indexed by string keys, with values of any type.
 * @since 3.0.0
 * @category Fundamental Objects
 */
export interface Mapish {
  [k: string]: unknown;
}

// Adapted from TypeShield

/**
 * `T`, or `null`.
 * @since 3.0.0
 * @category Data Types and Values
 */
export type MaybeNull<T> = T | null;

/**
 * `T`, or `undefined`.
 * @since 3.0.0
 * @category Data Types and Values
 */
export type MaybeDefined<T> = T | undefined;

/**
 * `T`, `null`, or `undefined`.
 * @since 3.0.0
 * @category Data Types and Values
 */
export type MaybeNullish<T> = T | null | undefined;

/**
 * An instance of a class that the host defines, such as `Blob`. It is `object`
 * where the project has no types for the host, so that using a guard for one does
 * not take `dom` in `lib` or `@types/node`.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @template TName The name of the class on the global object.
 */
export type HostInstance<TName extends string> =
  typeof globalThis extends Record<TName, { prototype: infer T }> ? T : object;

// A typed array is §23.2, and the type lives in @openinf/util-array with the
// guards that narrow to it.
export type { TypedArray } from '@openinf/util-array';
