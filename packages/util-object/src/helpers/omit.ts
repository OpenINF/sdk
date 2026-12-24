// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _isUnsafeKey } from '../_internal/_is-unsafe-key';

/** The keys that are never copied, whatever is asked for. */
type NeverCopied = symbol | '__proto__' | 'constructor' | 'prototype';

/**
 * `T` without those keys. Unlike `Omit`, it keeps the properties named beside an
 * index signature, and those that only some members of a union have.
 */
type Copied<T> = T extends unknown
  ? { [P in keyof T as Exclude<P, NeverCopied>]: T[P] }
  : never;

/**
 * What is left of `T` when any of its keys may have been removed: each property
 * it names may be missing, and an index signature stays as it is, since it
 * never promised that a key is there.
 */
type AnyOmitted<T> = {
  [P in keyof T as {} extends Record<P, 1> ? P : never]: T[P];
} & {
  [P in keyof T as {} extends Record<P, 1> ? never : P]?: T[P];
};

/**
 * Creates an object with the given properties removed. Only own enumerable
 * string-keyed properties are kept; symbol keys and the keys `__proto__`,
 * `constructor` and `prototype` are always left out. So are the methods an
 * instance gets from its class, which the result's type cannot tell apart from
 * its own properties.
 * @since 1.0.0
 * @category Fundamental Objects
 * @param obj An object to remove properties from.
 * @param props A list of properties to remove from the Object.
 * @returns An object with the given properties removed.
 * @example
 * ```ts
 * import { omit } from '@openinf/util-object';
 *
 * const user = { name: 'Ada', password: 'hunter2' };
 * const shown = omit(user, ['password']); // typed without `password`
 *
 * shown.name; // ↪ 'Ada'
 * Object.keys(shown); // ↪ ['name']
 * ```
 */
export function omit<T extends object, const K extends keyof T>(
  obj: T,
  props: readonly K[]
): string extends K
  ? AnyOmitted<Copied<T>>
  : number extends K
    ? AnyOmitted<Copied<T>>
    : Omit<T, K | NeverCopied>;
/**
 * Creates an object without the given properties, which are not known to be
 * keys of it, so any of its own may be missing from the result.
 * @param obj An object to remove properties from.
 * @param props A list of properties to remove from the Object.
 * @returns An object with the given properties removed.
 */
export function omit<T extends object>(
  obj: T,
  props: readonly PropertyKey[]
): Partial<Copied<T>>;
export function omit(
  obj: object,
  props: readonly PropertyKey[]
): Record<string, unknown> {
  const source = obj as Record<string, unknown>;
  // Built once. Scanning `props` per key would make this O(keys x props). A
  // number names the same property as its string, which is what a key reads as.
  const omitted = new Set(
    props.map((prop) => (typeof prop === 'number' ? String(prop) : prop))
  );
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(source)) {
    if (!omitted.has(key) && !_isUnsafeKey(key)) result[key] = source[key];
  }
  return result;
}
