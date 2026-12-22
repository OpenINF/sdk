// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from jQuery

import { _tagTester, isObject } from '@openinf/util-core';

/**
 * Names the kind of value `obj` is, in lower case: a `typeof` result for a
 * non-null primitive or a function, and for any other object `'array'`,
 * `'date'`, `'regexp'` or `'error'` when it is one, the primitive's name for a
 * `Boolean`, `Number`, `String` or `Symbol` wrapper, and `'object'` for
 * everything else, a `Map` or a `BigInt` wrapper included. Unlike
 * `typeof null`, which is `'object'`, this function reports null as `'null'`.
 *
 * Older documentation called this the internal `[[Class]]`, a slot the
 * language dropped in ES2015. What it reports comes from the internal slots
 * themselves, through the same checks as the guards, so an object that merely
 * sets `Symbol.toStringTag` does not change its answer.
 * @since 3.0.0
 * @category Data Types and Values
 * @param obj The value to query.
 * @returns The lowercased type name of `obj`.
 * @example
 * ```ts
 * import { type } from '@openinf/util-object';
 *
 * type(null); // ↪ 'null'
 * type([]); // ↪ 'array'
 * type(new Date()); // ↪ 'date'
 * type(new Map()); // ↪ 'object'
 * ```
 */
export function type(obj: unknown): string {
  if (obj === null) {
    return 'null';
  }
  if (obj === undefined) {
    return 'undefined';
  }
  if (!isObject(obj) && typeof obj !== 'function') {
    return typeof obj;
  }
  if (typeof obj === 'function') return 'function';
  try {
    if (Array.isArray(obj)) return 'array';
  } catch {
    return 'object';
  }
  if (_tagTester('Boolean')(obj)) return 'boolean';
  if (_tagTester('Number')(obj)) return 'number';
  if (_tagTester('String')(obj)) return 'string';
  if (_tagTester('Symbol')(obj)) return 'symbol';
  if (_tagTester('Date')(obj)) return 'date';
  if (_tagTester('RegExp')(obj)) return 'regexp';
  if (_tagTester('Error')(obj)) return 'error';
  return 'object';
}
