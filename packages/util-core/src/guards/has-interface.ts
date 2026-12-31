// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from TypeShield
// https://github.com/dtjohnson/typeshield/blob/master/src/guards/has-interface.ts

import { _isPlainObject } from '../_internal/_is-plain-object';
import { _objectSchema } from '../_internal/_object-schema';
import { _inside, _parts, type Composite } from '../_internal/_parts';
import type { Guard, OptionalGuard, Validator } from '../types';
import { isObjectLike } from './is-object-like';

type Validators = Record<PropertyKey, Validator>;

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

// A property that is left out reads as `undefined`, so only a guard for a type
// that includes `undefined` may be marked as one that lets that happen.
type PropertyGuard<T> = Guard<T> &
  (undefined extends T ? unknown : { readonly isOptional?: false });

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
        [TP in keyof T]-?: PropertyGuard<Required<T>[TP]>;
      }
    : never;

/**
 * Validators for every property of an interface whose optional properties may be
 * left out, so that each of those has a guard from {@link optional}. The kinds
 * of interface that {@link InterfaceValidators} rejects are rejected here too.
 * @since 3.1.0
 * @category Testing and Comparison Operations
 */
export type InterfaceValidatorsWithOptional<T extends object> = [
  InterfaceValidators<T>,
] extends [never]
  ? never
  : {
      /**
       * Property validators, including a property's complete function type.
       */
      [TP in keyof T]-?: {} extends Pick<T, TP>
        ? // With `exactOptionalPropertyTypes`, such a property may still refuse
          // `undefined`, which an `OptionalGuard` lets through.
          Record<TP, undefined> extends Pick<T, TP>
          ? OptionalGuard<T[TP]>
          : Guard<Required<T>[TP]> & Pick<OptionalGuard, 'isOptional'>
        : PropertyGuard<T[TP]>;
    };

type OptionalKey<T> = {
  [TP in keyof T]-?: {} extends Pick<T, TP> ? TP : never;
}[keyof T];

type Checked<T extends object> = [OptionalKey<T>] extends [never]
  ? Required<T> & object
  : T;

function isOptional(validator: Validator): boolean {
  return (validator as Partial<OptionalGuard>).isOptional === true;
}

// What a missing property is held to when its own validator accepts `undefined`.
const isPresent: Validator = () => false;
isPresent.expectation = 'be present';

// The first one, because a call can fit the next one as well, and that would say
// that a property is there although its guard lets it be left out.
/**
 * Creates a guard that tests if a value implements a specified interface.
 * Every listed property must be present, unless its guard comes from
 * {@link optional}. Only objects and functions pass; primitive values with
 * matching properties do not. Each validator must prove the property's full type,
 * including a method's arguments and return type.
 * @ignore
 * @param interfaceName The interface name to report in the error message.
 * @param validators The property validators (or function that returns them).
 * @returns The guard.
 * @example
 * ```ts
 * import { hasInterface, isString, optional } from '@openinf/util-core';
 *
 * interface User {
 *   name: string;
 *   nickname?: string | undefined;
 * }
 *
 * const isUser = hasInterface<User>('User', {
 *   name: isString,
 *   nickname: optional(isString),
 * });
 *
 * isUser({ name: 'Ada' }); // ↪ true
 *
 * isUser({ nickname: 'Countess' }); // ↪ false
 * ```
 */
export function hasInterface<T extends object>(
  interfaceName: string,
  validators:
    | InterfaceValidatorsWithOptional<T>
    | (() => InterfaceValidatorsWithOptional<T>)
): Guard<Checked<T>>;
/**
 * Creates a guard that tests if a value implements a specified interface.
 * Every listed property must be present, including properties optional in `T`,
 * so the result narrows to `Required<T>`. Only a guard from {@link optional}
 * lets a property be left out, which then reads as `undefined`. Only objects and
 * functions pass; primitive values with matching properties do not. Each
 * validator must prove the property's full type, including a method's arguments
 * and return type.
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
): Guard<Required<T> & object>;
// The last one, because TypeScript 7 explains a refused call by that alone, and
// this one points at the guard that is wrong.
/**
 * Creates a guard that tests if a value implements a specified interface whose
 * optional properties may be left out. Each of those has a guard from
 * {@link optional}, and the result narrows to `T`. Where TypeScript's
 * `exactOptionalPropertyTypes` is on, the type of such a property has to include
 * `undefined`, as in the example, because {@link optional} passes it.
 * @since 3.1.0
 * @category Testing and Comparison Operations
 * @param interfaceName The interface name to report in the error message.
 * @param validators The property validators (or function that returns them).
 * @returns The guard.
 * @example
 * ```ts
 * import { hasInterface, isString, optional } from '@openinf/util-core';
 *
 * interface User {
 *   name: string;
 *   nickname?: string | undefined;
 * }
 *
 * const isUser = hasInterface<User>('User', {
 *   name: isString,
 *   nickname: optional(isString),
 * });
 *
 * isUser({ name: 'Ada' }); // ↪ true
 *
 * isUser({ name: 'Ada', nickname: null }); // ↪ false
 * ```
 */
export function hasInterface<T extends object>(
  interfaceName: string,
  validators:
    | InterfaceValidatorsWithOptional<T>
    | (() => InterfaceValidatorsWithOptional<T>)
): Guard<T>;
export function hasInterface(
  interfaceName: string,
  validators: Validators | (() => Validators)
): Guard<object> {
  const gather = (): [PropertyKey, Validator][] => {
    const resolvedValidators =
      typeof validators === 'function' ? validators() : validators;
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
      resolvedValidators[key]!,
    ]);
  };
  let settled: [PropertyKey, Validator][] | undefined;
  const resolve = (): [PropertyKey, Validator][] => (settled ??= gather());
  const fits = (value: Record<PropertyKey, unknown>): boolean => {
    for (const [key, validator] of resolve()) {
      if (key in value ? !validator(value[key]) : !isOptional(validator)) {
        return false;
      }
    }
    return true;
  };
  const guard: Guard<object> = (value: unknown): value is object =>
    // A function is an object, and can implement an interface as well as any
    // other object can: a class with static members, for instance.
    isObjectLike(value) && fits(value);
  guard.expectation = `implement '${interfaceName}'`;
  guard.jsonSchema = (of) => ({
    title: interfaceName,
    ..._objectSchema(resolve(), of),
  });
  (guard as Composite)[_parts] = (value) =>
    isObjectLike(value)
      ? resolve()
          .filter(([key, validator]) => key in value || !isOptional(validator))
          .map(([key, validator]) => {
            const property = (value as Record<PropertyKey, unknown>)[key];
            return {
              key,
              validator:
                key in value || !validator(property) ? validator : isPresent,
              value: property,
            };
          })
      : [];
  (guard as Composite)[_inside] = (value) =>
    _isPlainObject(value) ? { keys: resolve() } : undefined;

  return guard;
}
