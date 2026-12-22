// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Dojo Framework.

import { _mixin } from '../_internal/_mixin';

/**
 * Copies the values of all enumerable (own or inherited) properties of one or
 * more source objects to the target object, recursively copying all nested
 * plain objects and arrays as well. Any other object (a function, a `Date`, a
 * `Map`, a class instance) is assigned by reference. Only string keys are
 * copied, and `__proto__`, `constructor` and `prototype` are skipped, since
 * writing them could reach a prototype.
 * @since 3.0.0
 * @category Fundamental Objects
 * @returns The modified target object
 * @example
 * ```ts
 * import { deepMixin } from '@openinf/util-object';
 *
 * const inherited = Object.create({ limits: { max: 5 } }) as Record<string, unknown>;
 * const target = deepMixin({}, inherited);
 *
 * (target['limits'] as { max: number }).max; // ↪ 5
 * ```
 */
export function deepMixin<
  T extends Record<string, unknown>,
  U extends Record<string, unknown>,
  V extends Record<string, unknown>,
  W extends Record<string, unknown>,
  X extends Record<string, unknown>,
  Y extends Record<string, unknown>,
  Z extends Record<string, unknown>,
>(
  target: T,
  source1: U,
  source2: V,
  source3: W,
  source4: X,
  source5: Y,
  source6: Z
): T & U & V & W & X & Y & Z;
export function deepMixin<
  T extends Record<string, unknown>,
  U extends Record<string, unknown>,
  V extends Record<string, unknown>,
  W extends Record<string, unknown>,
  X extends Record<string, unknown>,
  Y extends Record<string, unknown>,
>(
  target: T,
  source1: U,
  source2: V,
  source3: W,
  source4: X,
  source5: Y
): T & U & V & W & X & Y;
export function deepMixin<
  T extends Record<string, unknown>,
  U extends Record<string, unknown>,
  V extends Record<string, unknown>,
  W extends Record<string, unknown>,
  X extends Record<string, unknown>,
>(target: T, source1: U, source2: V, source3: W, source4: X): T & U & V & W & X;
export function deepMixin<
  T extends Record<string, unknown>,
  U extends Record<string, unknown>,
  V extends Record<string, unknown>,
  W extends Record<string, unknown>,
>(target: T, source1: U, source2: V, source3: W): T & U & V & W;
export function deepMixin<
  T extends Record<string, unknown>,
  U extends Record<string, unknown>,
  V extends Record<string, unknown>,
>(target: T, source1: U, source2: V): T & U & V;
export function deepMixin<
  T extends Record<string, unknown>,
  U extends Record<string, unknown>,
>(target: T, source: U): T & U;
export function deepMixin(
  target: Record<string, unknown>,
  ...sources: Record<string, unknown>[]
): Record<string, unknown> {
  return _mixin({
    deep: true,
    inherited: true,
    sources: sources,
    target: target,
  });
}
