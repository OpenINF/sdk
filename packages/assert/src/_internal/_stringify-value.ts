// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _inspect, _isPlainObject, _slotCheck } from '@openinf/util-core';

import { inspectValue } from '../helpers/inspect-value';
import { _exceedsDisplayBudget } from './_exceeds-display-budget';
import { _showTemporal } from './_show-temporal';

// By internal slot, because an object can give itself any tag, or one that
// throws when it is read.
const misstatedByString = [
  _slotCheck(Date, 'getTime', 'value', 'isDate'),
  ...(['BigInt', 'Boolean', 'Number', 'String', 'Symbol'] as const).map(
    (name) =>
      _slotCheck(globalThis[name], 'valueOf', 'value', `is${name}Object`)
  ),
];

/**
 * What `String` gives for a value.
 * @param value The value.
 * @returns The text, or `undefined` if there is none, as for an object without a
 * prototype or one whose `toString` throws.
 */
function textOf(value: unknown): string | undefined {
  try {
    return String(value);
  } catch {
    return undefined;
  }
}

/**
 * Whether `String` misleads about an object: it runs the elements of an array
 * together, so that `[]` is nothing and `['1']` is `1`, leaves out the
 * milliseconds of a `Date`, and shows a boxed primitive just as the primitive.
 * @param value The object.
 * @returns `true` if it does.
 */
function isMisstatedByString(value: object): boolean {
  if (Array.isArray(value) || ArrayBuffer.isView(value)) return true;
  return misstatedByString.some((hasSlot) => hasSlot(value));
}

/**
 * Whether JSON shows a value found inside another one as it is. It writes `NaN`
 * as `null`, and a `Map` as `{}`, and leaves out `undefined`.
 * @param value The value.
 * @returns `true` if it does.
 */
function isShownByJSON(value: unknown): boolean {
  switch (typeof value) {
    case 'string':
    case 'boolean':
      return true;
    case 'number':
      return Number.isFinite(value) && !Object.is(value, -0);
    case 'object':
      return value === null || Array.isArray(value) || _isPlainObject(value);
    default:
      return false;
  }
}

/**
 * Whether an object has a property that JSON leaves out: one named by a symbol,
 * or one of an array that is not an element.
 * @param value The object.
 * @returns `true` if it has one that is enumerable.
 */
function hasPropertyJSONOmits(value: object): boolean {
  return (
    (Array.isArray(value) && Object.keys(value).length > value.length) ||
    Object.getOwnPropertySymbols(value).some((symbol) =>
      Object.prototype.propertyIsEnumerable.call(value, symbol)
    )
  );
}

/**
 * Writes an object as JSON.
 * @param value The object.
 * @returns The JSON, or `undefined` if it would misstate what the object holds.
 */
function describeAsJSON(value: object): string | undefined {
  const replacer = function (
    this: Record<string, unknown>,
    key: string,
    child: unknown
  ): unknown {
    // `child` is what a `toJSON` returned, if the value has one.
    const held = this[key];
    if (
      held !== child ||
      (held !== value && !isShownByJSON(held)) ||
      (typeof held === 'object' && held !== null && hasPropertyJSONOmits(held))
    ) {
      throw new TypeError('JSON would misstate this value');
    }
    return child;
  };
  try {
    return JSON.stringify(value, replacer);
  } catch {
    // Also for an object that contains itself, or a `toJSON` that throws.
    return undefined;
  }
}

/**
 * Describes an object on one line, much as it is written in source.
 * @param value The object.
 * @returns The description.
 */
function describeOnOneLine(value: object): string {
  return _showTemporal(value, (shown) =>
    _inspect(shown, {
      breakLength: Infinity,
      compact: true,
      // A Buffer describes itself by its first bytes only.
      customInspect: !ArrayBuffer.isView(shown),
      depth: Infinity,
      maxArrayLength: Infinity,
      maxStringLength: Infinity,
    })
  );
}

/**
 * Describes an object that is not too big to show in full.
 * @param value The object.
 * @returns The description.
 */
function describeObject(value: object): string {
  if (isMisstatedByString(value)) return describeOnOneLine(value);
  const text = textOf(value);
  if (text === '[object Object]') {
    return describeAsJSON(value) ?? describeOnOneLine(value);
  }
  return text === undefined || text === '' || /^\[object .*\]$/.test(text)
    ? describeOnOneLine(value)
    : text;
}

/**
 * Describes a value for an assertion message. A primitive is written as it
 * would be in source, so that `'4'`, `4` and `4n` can be told apart, as can
 * `0` and `-0`. An object is written as `String` gives it, if that says
 * anything, then as JSON, if that leaves nothing out, and otherwise as
 * `util.inspect` does, which is how an array, a `Date` and a boxed primitive
 * are always written. Describing a value never throws in place of the
 * assertion it is describing. An object too big to show in full goes straight
 * to `inspectValue`, which shows its top level only: the others all repeat a
 * shared object wherever it is reached. So does one with an enumerable
 * getter, which `String` and JSON would run, and which could answer with
 * anything.
 * @private
 * @param value The value to describe.
 * @returns The description.
 */
export function _stringifyValue(value: unknown): string {
  if (typeof value === 'number') {
    return Object.is(value, -0) ? '-0' : String(value);
  }
  if (typeof value === 'bigint') return `${value}n`;
  if (typeof value === 'string') {
    // Without these limits a long string is split into lines joined by `+`, and
    // a very long one is cut short, which can hide the part that differs.
    return _inspect(value, {
      breakLength: Infinity,
      maxStringLength: Infinity,
    });
  }
  try {
    if (typeof value !== 'object' || value === null) return String(value);
    return _exceedsDisplayBudget(value, undefined, true)
      ? inspectValue(value, true)
      : describeObject(value);
  } catch {
    return inspectValue(value, true);
  }
}
