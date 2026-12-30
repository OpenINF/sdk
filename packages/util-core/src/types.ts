// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

////////////////////////////////////////////////////////////////////////////////
// Adapted from TypeShield
////////////////////////////////////////////////////////////////////////////////

/**
 * Safer version of `Function` which should not be called.
 * Every callable function is assignable to this, but a class, which can only be
 * constructed, is not, and this is not assignable to every function.
 * @since 3.0.0
 * @category Data Types and Values
 */
export type AnyFunction = (...args: never[]) => void;

/**
 * Any constructor, whatever arguments it takes and whatever it constructs.
 * @since 3.0.0
 * @category Data Types and Values
 */
export type AnyConstructor = new (...args: any[]) => unknown;

/**
 * An object with string keys and values of any type.
 * @since 3.0.0
 * @category Data Types and Values
 */
export type AnyObject = Record<string, any>;

/**
 * A string, or an array-like of numbers.
 * @since 3.0.0
 * @category Indexed Collections
 */
export type Arrayish = string | ArrayLike<number>;

////////////////////////////////////////////////////////////////////////////////
// Adapted from TypeShield
////////////////////////////////////////////////////////////////////////////////

/**
 * An object that has an optional expectation string.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 */
export interface HasExpectation {
  /**
   * An expectation string to use for error messages in assertions.
   */
  expectation?: string | (() => string);
}

/**
 * A [JSON Schema](https://json-schema.org), as an object of its keywords.
 * @since 3.1.0
 * @category Testing and Comparison Operations
 */
export type JsonSchema = Readonly<Record<string, unknown>>;

/**
 * An object that can say in JSON Schema which values it accepts.
 * @since 3.1.0
 * @category Testing and Comparison Operations
 */
export interface HasJsonSchema {
  /**
   * The JSON Schema of the values it accepts, for a library that asks for one.
   *
   * A guard made from others has a function that makes it. That is called with
   * another function, which gives the JSON Schema of each of the others, and with
   * the version of JSON Schema that is asked for. What it gives becomes part of a
   * bigger one, so a `$ref` in it has to come from that other function.
   */
  jsonSchema?:
    | JsonSchema
    | ((
        of: (validator: Validator, key?: PropertyKey) => JsonSchema,
        target: string
      ) => JsonSchema);
}

/**
 * A function that performs a validation on an unknown value and returns a
 * boolean.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 */
export type Validator = ((value: unknown) => boolean) &
  HasExpectation &
  HasJsonSchema;

/**
 * A function that performs a validation on an unknown value and returns a
 * boolean indicating the type of the value.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 */
export type Guard<T = unknown> = ((value: unknown) => value is T) &
  HasExpectation &
  HasJsonSchema;

/**
 * A guard for a property that may be left out, as {@link optional} makes one.
 * It narrows to `T` or `undefined`, which is what reading such a property gives.
 * @since 3.1.0
 * @category Testing and Comparison Operations
 * @template T The type of the property when it is there.
 */
export interface OptionalGuard<T = unknown> extends Guard<T | undefined> {
  /** Lets a guard for objects accept one without the property. */
  readonly isOptional: true;
}

/**
 * The type a guard narrows to, so that a guard can be the only place where a
 * type is written.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @template TGuard The type of the guard.
 * @example
 * ```ts
 * import {
 *   isArrayOf,
 *   isString,
 *   type GuardedType,
 * } from '@openinf/util-core';
 *
 * const isTags = isArrayOf(isString);
 *
 * type Tags = GuardedType<typeof isTags>; // string[]
 * ```
 */
export type GuardedType<TGuard extends (value: any) => boolean> =
  TGuard extends (value: any) => value is infer T ? T : never;

/**
 * Interface for defining a type-specific method for determining equality.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 */
export interface Equatable {
  /**
   * Check if this object is equal to another unknown value.
   * @param other Another value to compare to.
   * @returns True if equal; else false if not equal.
   */
  equals(other: unknown): boolean;
}

/**
 * Interface for defining a type-specific method for relation.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 */
export interface Comparable {
  /**
   * Compare this object to another unknown value.
   * @param other Another value to compare to.
   * @returns The result of the comparison.
   */
  compareTo(other: unknown): ComparisonResult;
}

/**
 * The result of an object comparison.
 * * `0` if the objects are equal.
 * * `-1` if the current instance is less than the other.
 * * `1` if the current instance is greater than the other.
 * * `undefined` if the objects are not comparable to each other.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 */
export type ComparisonResult = -1 | 0 | 1 | undefined;

/**
 * Union of types that TypeScript can narrow to literal types.
 * @since 3.0.0
 * @category Data Types and Values
 */
export type Narrowable =
  string | number | boolean | undefined | null | void | {};

/**
 * The phantom property a {@link Tagged} type carries.
 *
 * Exists only in the type system; there is no such property at runtime.
 * @since 3.0.0
 * @category Data Types and Values
 * @template T The tag's unique string name.
 */
export type Tag<T extends string> = {
  [K in T]: void;
};

/**
 * Brands `TValue` with a unique tag, making it *nominally* distinct from
 * other types with the same shape.
 *
 * TypeScript is structurally typed, so two aliases of the same underlying
 * type are freely interchangeable. That silently permits a whole class of
 * bug:
 * ```ts
 * type UserId = string;
 * type PostId = string;
 *
 * declare const userId: UserId;
 * const postId: PostId = userId; // compiles, but is a bug
 * ```
 *
 * Branding gives each one a distinct identity, so the compiler catches it:
 * ```ts
 * import type { Tagged } from '@openinf/util-core';
 *
 * type UserId = Tagged<string, '__UserId__'>;
 * type PostId = Tagged<string, '__PostId__'>;
 *
 * declare const userId: UserId;
 * const postId: PostId = userId; // error: '__PostId__' is missing
 * ```
 *
 * ### When to reach for this
 *
 * Brand a type when the underlying type **cannot express the constraint you
 * care about**, and something must be checked or validated to establish it:
 *
 * - Values that share a representation but not a meaning: `UserId` vs
 *   `PostId`, `Celsius` vs `Fahrenheit`, `Meters` vs `Feet`.
 * - Values carrying a proof obligation: `SanitizedHtml` vs a raw `string`,
 *   `AbsolutePath` vs any `string`, `ValidatedConfig` vs parsed input.
 * - Numeric refinements, which is how this package uses it internally:
 *   `number` cannot say "integer" or "positive", so `@openinf/util`'s
 *   `Integer` and friends brand it.
 *
 * Because a branded value can only be produced by something that asserts the
 * tag, pair each brand with a guard or validator that mints it. Consumers
 * then cannot fabricate one by accident, which is the entire point.
 *
 * ### When not to
 *
 * Do **not** brand a type that already describes exactly the set you mean.
 * A brand adds no information there, and actively gets in the way: a value
 * of the underlying type is no longer assignable to the branded one, so
 * ordinary values can't be passed to functions expecting it.
 *
 * `string`, `number`, `boolean`, `symbol`, and `bigint` are already nominal
 * — nothing else is assignable to them, and no structural impostor is
 * possible. `Date`, `Error`, and other built-in object types are structural
 * in principle, but impersonating one means implementing its entire
 * interface, and a runtime guard rejects impostors anyway. So
 * `Tagged<string, '__String__'>` and `Tagged<Date, '__Date__'>` buy nothing
 * that `string` and `Date` don't already provide.
 * @since 3.0.0
 * @category Data Types and Values
 * @template TValue The underlying runtime type.
 * @template TTag A unique string identifying the brand, by convention
 *  written as `'__Name__'`.
 */
export type Tagged<TValue, TTag extends string> = TValue & Tag<TTag>;
