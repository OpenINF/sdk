// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _issuesOf } from '../_internal/_issues-of';
import { _convert, _inside, type Composite } from '../_internal/_parts';
import type { Guard, Validator } from '../types';
import type { StandardIssue } from './to-standard-schema';

/**
 * What {@link clean} gives: a value that the guard accepts, or what is wrong.
 * @since 3.2.0
 * @experimental
 * @category Testing and Comparison Operations
 * @template T The type that the guard narrows to.
 */
export type CleanResult<T> =
  | { readonly value: T; readonly issues?: undefined }
  | { readonly value?: undefined; readonly issues: readonly StandardIssue[] };

// Any key can be in data, `__proto__` too, which an assignment would act on.
function put(target: object, key: PropertyKey, value: unknown): void {
  if (key === '__proto__') {
    Object.defineProperty(target, key, {
      value,
      configurable: true,
      enumerable: true,
      writable: true,
    });
  } else {
    (target as Record<PropertyKey, unknown>)[key] = value;
  }
}

/** What was found out about the values that one validator got. */
type Findings<T> = Map<Validator, { given: unknown; found: T }[]>;

/**
 * What was found out at one place in the data while the guards given to `or` were
 * tried. A guard inside itself would otherwise be asked twice as often at each
 * level, and a conversion could give another value than the one that was accepted.
 * It is kept by place, so that equal text in two places never becomes one object.
 */
interface Place {
  readonly choices: Findings<Validator | undefined>;
  readonly conversions: Findings<unknown>;
  readonly inside: Map<PropertyKey, Place>;
}

function newPlace(): Place {
  return { choices: new Map(), conversions: new Map(), inside: new Map() };
}

function findOnce<T>(
  findings: Findings<T>,
  validator: Validator,
  given: unknown,
  find: () => T
): T {
  const known = findings.get(validator) ?? [];
  findings.set(validator, known);
  const same = known.find((each) => Object.is(each.given, given));
  if (same !== undefined) return same.found;
  const found = find();
  known.push({ given, found });
  return found;
}

/** Reads data, however deep it goes. There is a place only inside an `or`. */
class Reader {
  private convert(
    validator: Composite,
    value: unknown,
    place?: Place
  ): unknown {
    const convert = validator[_convert];
    if (convert === undefined) return value;
    return place === undefined
      ? convert(value)
      : findOnce(place.conversions, validator, value, () => convert(value));
  }

  private choose(
    validator: Validator,
    choices: readonly Validator[],
    value: unknown,
    place: Place
  ): Validator | undefined {
    return findOnce(place.choices, validator, value, () =>
      choices.find((each) => each(this.read(each, value, place)))
    );
  }

  private copy(
    value: unknown,
    keys: Iterable<readonly [PropertyKey, Validator | readonly Validator[]]>,
    place?: Place
  ): unknown {
    const isList = Array.isArray(value);
    const source = value as Record<PropertyKey, unknown>;
    // A guard reads inherited fields too, and an object without a prototype has
    // none.
    const target: object = isList
      ? []
      : Object.getPrototypeOf(source) === null
        ? Object.create(null)
        : {};
    for (const [key, asked] of keys) {
      const isThere = isList || Object.hasOwn(source, key);
      let inner: Place | undefined;
      if (place !== undefined) {
        inner = place.inside.get(key) ?? newPlace();
        place.inside.set(key, inner);
      }
      const part = this.read(asked, isThere ? source[key] : undefined, inner);
      if (isThere || part !== undefined) put(target, key, part);
    }
    return target;
  }

  private readAll(
    validators: readonly Validator[],
    raw: unknown,
    place: Place
  ): unknown {
    let value = raw;
    const lists: (readonly (readonly [PropertyKey, Validator])[])[] = [];
    const converted = new Set<Validator>();
    // Gives false once a conversion has changed the value, since that can change
    // the choice and the keys of every guard, the earlier ones too.
    const visit = (validator: Composite): boolean => {
      if (!converted.has(validator)) {
        converted.add(validator);
        const before = value;
        value = this.convert(validator, value, place);
        if (!Object.is(before, value)) return false;
      }
      const inside = validator[_inside]?.(value);
      if (inside === undefined) return true;
      if ('all' in inside) return inside.all.every(visit);
      if ('any' in inside) {
        const choice = this.choose(validator, inside.any, value, place);
        return choice === undefined || visit(choice);
      }
      lists.push(inside.keys);
      return true;
    };
    while (!validators.every(visit)) lists.length = 0;
    if (lists.length === 0) return value;
    const named = new Map<PropertyKey, Validator[]>();
    for (const [key, each] of lists.flat()) {
      named.set(key, [...(named.get(key) ?? []), each]);
    }
    return this.copy(value, named, place);
  }

  public read(
    asked: Validator | readonly Validator[],
    raw: unknown,
    place?: Place
  ): unknown {
    if (typeof asked !== 'function') {
      return this.readAll(asked, raw, place ?? newPlace());
    }
    const validator = asked as Composite;
    const value = this.convert(validator, raw, place);
    const inside = validator[_inside]?.(value);
    if (inside === undefined) return value;
    if ('keys' in inside) return this.copy(value, inside.keys, place);
    if ('all' in inside) {
      const only = inside.all.length === 1 ? inside.all.at(0) : undefined;
      return this.read(only ?? inside.all, value, place);
    }
    const here = place ?? newPlace();
    const choice = this.choose(validator, inside.any, value, here);
    return choice === undefined ? value : this.read(choice, value, here);
  }
}

/**
 * Makes a new value of only what a guard names, or says what is wrong. Use it
 * where data comes in, such as a request, a form or the settings of a program.
 *
 * Whatever else the data has is left out, at any depth: a field that nobody asked
 * for, such as `isAdmin`, does not get through. Parts of the guard that are made
 * with {@link fromText}, {@link withConversion} or {@link withDefault} convert
 * their part of the data or fill it in. What was given stays as it was.
 *
 * The guard itself goes on accepting finished values only, so it is right for
 * what `clean` gives, not for what it takes.
 *
 * Only the inside of arrays, plain objects and `process.env` is looked at, and
 * only where the guard says what belongs there. {@link isObject}, for one, or a
 * function of your own, says nothing about it, so everything stays, and the
 * result holds the very object that was given. Of the guards given to
 * {@link or}, the first that accepts the value decides what is left out. It is
 * chosen before other guards fill anything in, so a default never takes the
 * place of what was given.
 * @since 3.2.0
 * @experimental
 * @category Testing and Comparison Operations
 * @template T The type that the guard narrows to.
 * @param guard The guard.
 * @param value The data.
 * @returns An object with the new value, or with a list of issues.
 * @example
 * ```ts
 * import {
 *   clean,
 *   fromText,
 *   hasInterface,
 *   isBoolean,
 *   isNumber,
 *   isString,
 *   withDefault,
 * } from '@openinf/util-core';
 *
 * const isSettings = hasInterface<{
 *   host: string;
 *   port: number;
 *   debug: boolean;
 * }>('Settings', {
 *   host: withDefault(isString, 'localhost'),
 *   port: fromText(isNumber),
 *   debug: withDefault(fromText(isBoolean), false),
 * });
 *
 * const { value } = clean(isSettings, { port: '3000', path: '/bin' });
 * value; // ↪ { host: 'localhost', port: 3000, debug: false }
 *
 * const { issues } = clean(isSettings, { port: '' });
 * issues; // ↪ [{ message: 'Expected value to be a number', path: ['port'] }]
 * ```
 */
export function clean<T>(guard: Guard<T>, value: unknown): CleanResult<T> {
  const cleaned = new Reader().read(guard, value);
  return guard(cleaned)
    ? { value: cleaned }
    : { issues: [..._issuesOf(guard, cleaned)] };
}
