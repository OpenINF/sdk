// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hostModule } from './_host-module';

type Predicate = (value: unknown) => boolean;

// Node.js, Deno and Bun can read an internal slot without calling a method that
// throws when it is missing. The answers are the same as the probes below give,
// but a probe that fails has to build an error and its stack first, which costs
// a hundred times more, and a guard is asked about other types all the time.
const hostTypes = _hostModule<{ types?: Record<string, Predicate> }>(
  'node:util'
)?.['types'];

const { apply } = Reflect;
const { getOwnPropertyDescriptor } = Object;

/**
 * Finds one of the checks in the host's `util.types`.
 * @private
 * @param name The check's name.
 * @returns The check, or `undefined` where the host has none by that name.
 */
export function _hostCheck(name: string): Predicate | undefined {
  return hostTypes?.[name];
}

/**
 * Creates a check for the internal slot that a built-in's constructor gives
 * its instances. Each guard makes its own, so that a bundle holds only the
 * checks of the guards it uses.
 *
 * The method or getter that probes for the slot is captured here, once. One
 * obtained from the input could be overridden, and could run arbitrary code.
 * @private
 * @param constructor The built-in, or `undefined` where the host lacks it: a
 * value of a type the runtime does not have cannot be one.
 * @param key A method or getter on its prototype that throws for a receiver
 * without the slot, and changes nothing on one that has it.
 * @param kind Whether that is a method or a getter.
 * @param host The name of the same check in `util.types`, if there is one.
 * @param args What to call the method with.
 * @returns The check.
 */
export function _slotCheck(
  constructor: { prototype: object } | undefined,
  key: string,
  kind: 'value' | 'get' = 'value',
  host = '',
  args: unknown[] = []
): Predicate {
  if (constructor === undefined) return () => false;
  const method = getOwnPropertyDescriptor(constructor.prototype, key)?.[
    kind
  ] as (this: unknown) => unknown;
  return (
    _hostCheck(host) ??
    ((value) => {
      if (
        value === null ||
        (typeof value !== 'object' && typeof value !== 'function')
      ) {
        return false;
      }
      try {
        apply(method, value, args);
        return true;
      } catch {
        return false;
      }
    })
  );
}

/**
 * Captures a method or getter that reads what a built-in object holds, so that
 * one overridden on the value is never asked instead.
 * @private
 * @param prototype The built-in prototype it is defined on, or `undefined`
 * where the host lacks the built-in: there is then nothing to call it on.
 * @param key Its name.
 * @param kind Whether it is a method or a getter.
 * @returns A function that calls it on an object.
 */
export function _slotReader<R>(
  prototype: object | undefined,
  key: string,
  kind: 'value' | 'get' = 'get'
): (target: object, ...args: unknown[]) => R {
  const method = (prototype &&
    getOwnPropertyDescriptor(prototype, key)?.[kind]) as (
    this: unknown,
    ...args: unknown[]
  ) => R;
  return (target, ...args) => apply(method, target, args);
}

/**
 * The global object, for the built-ins that not every host has. Read them by a
 * quoted name: a minifier that renames properties, such as Closure Compiler's
 * ADVANCED mode, renames any it has no declaration for, and the guard of a
 * built-in that cannot be found always says `false`.
 * @private
 */
export const _globals = globalThis as unknown as Record<
  string,
  { prototype: object } | undefined
>;
