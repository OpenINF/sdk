// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _partialExpectationOf } from '../_internal/_expectation-of';
import type { HasExpectation, Tag, Validator } from '../types';
import type { Primitive } from './is-primitive';

/** What a value of type `V` can be that `T` accepts, if anything. */
type Overlap<V, T, TSorted> = [Extract<T, V>] extends [never]
  ? TSorted extends true
    ? never
    : V extends Primitive
      ? // Two patterns, such as `a${string}` and `${string}b`, can share values.
        V & Extract<T, Primitive>
      : V & Exclude<T, Primitive>
  : Extract<T, V>;

type RefusedMember<V, T, TSorted> = V extends T
  ? never
  : [Overlap<V, T, TSorted>] extends [never]
    ? V
    : V & Tag<'__Refused__'>;

/**
 * What is left of a type when another one is refused. A type that fits the
 * refused one only partly, such as `string` where that is `'a'`, gets a tag:
 * some of its values pass and others do not, so it has to stay on both sides.
 *
 * An object can also have what two unrelated types ask for. In a union that
 * names the refused type, such as `Map | Set`, its other members are taken not
 * to, which is how TypeScript narrows a union itself.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @template V The type of the value.
 * @template T The type that is refused.
 */
export type Refused<V, T> = unknown extends V
  ? Extract<Refused<Primitive | object, T>, V>
  : RefusedMember<V, T, [Extract<V, T>] extends [never] ? false : true>;

/**
 * A guard for everything that another one refuses. It carries an expectation,
 * which this type leaves out: TypeScript only infers `Array.prototype.filter`'s
 * result from a generic function that has no other members.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @template T The type that the other guard is for.
 */
export type NegatedGuard<T> = <V>(value: V) => value is Refused<V, T>;

/**
 * Creates a guard that tests if a value fails another one.
 *
 * It has no JSON Schema. The one of `guard` may let more through than `guard`
 * does, and turned around it would refuse what this guard accepts.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param guard The guard to turn around.
 * @returns A guard that passes whatever `guard` refuses.
 * @example
 * ```ts
 * import { not, isString } from '@openinf/util-core';
 *
 * const mixed: (string | number)[] = ['a', 1, 'b', 2];
 * const numbers: number[] = mixed.filter(not(isString));
 *
 * numbers; // ↪ [1, 2]
 * ```
 */
export function not<T>(
  guard: ((value: unknown) => value is T) & HasExpectation
): unknown extends T ? Validator : NegatedGuard<T>;
export function not(validator: Validator): Validator;
export function not(validator: Validator): Validator {
  const negated: Validator = (value: unknown): boolean => !validator(value);
  negated.expectation = () => `not ${_partialExpectationOf(validator)}`;
  return negated;
}
