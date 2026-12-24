// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield
// https://github.com/dtjohnson/typeshield/blob/master/src/guards/has-interface.ts

import { _parts, type Composite } from '../_internal/_parts';
import type { Guard, Validator } from '../types';
import { isObjectLike } from './is-object-like';

type IndexKey<T extends object> = {
  [Key in keyof Required<T>]: {} extends Pick<Required<T>, Key> ? Key : never;
}[keyof T];

type SupportsInterface<T, Whole = T> = T extends object
  ? [Whole] extends [T]
    ? T extends (...args: never[]) => unknown
      ? false
      : T extends abstract new (...args: never[]) => unknown
        ? false
        : [IndexKey<T>] extends [never]
          ? true
          : false
    : false
  : false;

/**
 * Validators for every required property of a finite, non-callable interface.
 * Call signatures, constructors, index signatures, and unions cannot be
 * established by checking a fixed list of properties and are rejected.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 */
export type InterfaceValidators<T extends object> = [T] extends [never]
  ? never
  : SupportsInterface<T> extends true
    ? {
        /**
         * Property validators, including a property's complete function type.
         */
        [TP in keyof T]-?: Guard<Required<T>[TP]>;
      }
    : never;

// What a missing property is held to when its own validator accepts `undefined`.
const isPresent: Validator = () => false;
isPresent.expectation = 'be present';

/**
 * Creates a guard that tests if a value implements a specified interface.
 * Every listed property must be present, including properties optional in `T`,
 * so the result narrows to `Required<T>`. Only objects and functions pass;
 * primitive values with matching properties do not. Each validator must prove
 * the property's full type, including a method's arguments and return type.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param interfaceName The interface name to report in the error message.
 * @param validators The property validators (or function that returns them).
 * @returns The guard.
 * @example
 * ```ts
 * import { hasInterface, isNumber, isString } from '@openinf/util-core';
 *
 * interface Point {
 *   x: number;
 *   y: number;
 * }
 *
 * const isPoint = hasInterface<Point>('Point', {
 *   x: isNumber,
 *   y: isNumber,
 * });
 *
 * isPoint({ x: 0, y: 0 }); // ↪ true
 *
 * isPoint({ x: 0 }); // ↪ false
 * ```
 */
export function hasInterface<T extends object>(
  interfaceName: string,
  validators: InterfaceValidators<T> | (() => InterfaceValidators<T>)
): Guard<Required<T> & object> {
  const resolve = (): [PropertyKey, Validator][] => {
    const resolvedValidators =
      typeof validators === 'function' ? validators() : validators;
    const validatorRecord = resolvedValidators as Record<PropertyKey, Guard>;
    const keys = new Set<PropertyKey>();
    let current: object | null = resolvedValidators;

    // Validator maps can be class instances, whose declarations live on the
    // prototype as non-enumerable accessors. Walk those declarations without
    // accidentally treating Object.prototype itself as part of the map, or a
    // prototype's own `constructor` back-reference as a declared validator.
    while (current !== null && current !== Object.prototype) {
      const proto = current;
      for (const key of Reflect.ownKeys(proto)) {
        if (
          key !== 'constructor' ||
          (
            Object.getOwnPropertyDescriptor(proto, key)?.value as
              { prototype?: unknown } | undefined
          )?.prototype !== proto
        ) {
          keys.add(key);
        }
      }
      current = Object.getPrototypeOf(proto) as object | null;
    }

    return [...keys].map((key) => [
      key,
      // key comes from Reflect.ownKeys(resolvedValidators), so it is guaranteed present.
      // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
      validatorRecord[key]!,
    ]);
  };
  const guard: Guard<Required<T> & object> = (
    value: unknown
  ): value is Required<T> & object =>
    // A function is an object, and can implement an interface as well as any
    // other object can: a class with static members, for instance.
    isObjectLike(value) &&
    resolve().every(
      ([key, validator]) =>
        key in value && validator((value as Record<PropertyKey, unknown>)[key])
    );
  guard.expectation = `implement '${interfaceName}'`;
  (guard as Composite)[_parts] = (value) =>
    isObjectLike(value)
      ? resolve().map(([key, validator]) => {
          const property = (value as Record<PropertyKey, unknown>)[key];
          return {
            key,
            validator:
              key in value || !validator(property) ? validator : isPresent,
            value: property,
          };
        })
      : [];

  return guard;
}
