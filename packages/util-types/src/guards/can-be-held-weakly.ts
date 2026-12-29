// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Missing from Node.js

import { isObjectLike } from '@openinf/util-core';

// Firefox before 146 holds no symbol weakly, so the engine has the last word.
function takesSymbol(value: symbol): boolean {
  try {
    new WeakSet().add(value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Detects whether `value` can be held weakly, the CanBeHeldWeakly operation of
 * section 9.13 of the specification: whether `WeakRef`, `WeakMap`, `WeakSet`
 * and `FinalizationRegistry` will take it, rather than throwing a `TypeError`.
 *
 * Every object qualifies, functions among them. So does a symbol, unless it is
 * one `Symbol.for` put in the global registry, which lives as long as the
 * realm and so could never be collected. A well-known symbol such as
 * `Symbol.iterator` is not registered, and does qualify. Nothing else does. In a
 * runtime that holds only objects weakly, no symbol qualifies.
 * @since 3.0.0
 * @category Managing Memory
 * @param value The value to identify.
 * @returns `true` if `value` can be held weakly; else, `false`.
 * @example
 * ```ts
 * import { canBeHeldWeakly } from '@openinf/util-types';
 *
 * canBeHeldWeakly({}); // ↪ true
 *
 * canBeHeldWeakly(Symbol('unregistered')); // ↪ true
 *
 * canBeHeldWeakly(Symbol.for('registered')); // ↪ false
 *
 * canBeHeldWeakly('a string'); // ↪ false
 * ```
 */
export function canBeHeldWeakly(value: unknown): boolean {
  return (
    isObjectLike(value) || (typeof value === 'symbol' && takesSymbol(value))
  );
}
canBeHeldWeakly.expectation = 'be an object or symbol that can be held weakly';
canBeHeldWeakly.jsonSchema = { type: ['object', 'array'] };
