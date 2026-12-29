// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * An object of any type, including one an `interface` or a class describes,
 * unless it is iterable. An array, a `Map` or a `Set` keeps its contents where
 * reading it key by key does not find them.
 * @private
 */
export type _StringKeyed =
  | (object & { readonly [Symbol.iterator]?: never })
  // Lets an object literal name any property.
  | Record<string, unknown>;

/**
 * The type of the values under the string keys of an object. It is `unknown`
 * where the type names no such key, as `object` and `{}` do not. Each member of
 * a union is asked for its own keys, since `keyof` a union has only the shared
 * ones.
 * @private
 */
export type _ValueOf<T> = T extends unknown
  ? [Exclude<keyof T, symbol>] extends [never]
    ? unknown
    : T[Exclude<keyof T, symbol>]
  : never;
