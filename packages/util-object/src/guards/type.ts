// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from jQuery

import { _isError, _isRegExp, _slotCheck, isObject } from '@openinf/util-core';

import { isBooleanObject } from './is-boolean-object';
import { isSymbolObject } from './is-symbol-object';

const isDate = _slotCheck(Date, 'getTime', 'value', 'isDate');
const isNumberObject = _slotCheck(Number, 'valueOf', 'value', 'isNumberObject');
const isStringObject = _slotCheck(String, 'valueOf', 'value', 'isStringObject');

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
  if (isBooleanObject(obj)) return 'boolean';
  if (isNumberObject(obj)) return 'number';
  if (isStringObject(obj)) return 'string';
  if (isSymbolObject(obj)) return 'symbol';
  if (isDate(obj)) return 'date';
  if (_isRegExp(obj)) return 'regexp';
  if (_isError(obj)) return 'error';
  return 'object';
}
