// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _isPlainObject } from '@openinf/util-core';

/**
 * A value that JSON can hold.
 * @since 3.0.0
 * @category Structured Data
 */
export type JSONValue =
  string | number | boolean | null | JSONValue[] | { [key: string]: JSONValue };

function _isAccessor(property: PropertyDescriptor): boolean {
  return property.get !== undefined || property.set !== undefined;
}

/**
 * Detects whether `value` can be written as JSON and read back the same: `null`, a
 * boolean, a string, a finite number, or an array or plain object with nothing
 * but such values in it.
 *
 * `JSON.stringify` turns anything else into something different or leaves it out:
 * `undefined`, `NaN`, a `Date`, a `Map`, a hole in an array, a property with a
 * symbol key. Only `-0` passes and still changes, to `0`. An object that
 * contains itself, which it throws for, is refused.
 *
 * A property with a getter is refused whatever it returns. A getter is code: it
 * can answer differently the next time, or change what was already checked.
 * So can a proxy, but not every host can tell that a value is one. A proxy is
 * checked by the answers it gives.
 * @since 3.0.0
 * @category Structured Data
 * @param value The value to identify.
 * @returns `true` if `value` is a JSON value; else, `false`.
 * @example
 * ```ts
 * import { isJSONValue } from '@openinf/util-types';
 *
 * isJSONValue({ a: [1, 'b', null] }); // ↪ true
 *
 * isJSONValue({ a: undefined }); // ↪ false
 *
 * isJSONValue(new Date()); // ↪ false
 * ```
 */
export function isJSONValue(value: unknown): value is JSONValue {
  const inside = new Set<object>();
  // An object reached along many paths is checked once.
  const passed = new Set<object>();

  const check = (item: unknown): boolean => {
    if (item === null) return true;
    switch (typeof item) {
      case 'string':
      case 'boolean':
        return true;
      case 'number':
        return Number.isFinite(item);
      case 'object':
        break;
      default:
        return false;
    }
    if (passed.has(item)) return true;
    if (inside.has(item)) return false;

    const isArray = Array.isArray(item);
    if (!isArray && !_isPlainObject(item)) return false;
    // What this returns would be written instead.
    const toJSON = Object.getOwnPropertyDescriptor(item, 'toJSON');
    if (
      (toJSON !== undefined && _isAccessor(toJSON)) ||
      typeof (item as { toJSON?: unknown }).toJSON === 'function'
    ) {
      return false;
    }
    // What is on an array beside its elements would be left out.
    if (
      isArray &&
      Object.keys(item).some((key) => {
        const index = Number(key) >>> 0;
        return String(index) !== key || index >= item.length;
      })
    ) {
      return false;
    }
    if (
      Object.getOwnPropertySymbols(item).some((symbol) =>
        Object.prototype.propertyIsEnumerable.call(item, symbol)
      )
    ) {
      return false;
    }

    const checkProperty = (key: string): boolean => {
      const property = Object.getOwnPropertyDescriptor(item, key);
      return (
        property !== undefined &&
        !_isAccessor(property) &&
        // Read as `JSON.stringify` does, since a proxy can describe a property
        // with one value and answer with another.
        check((item as Record<string, unknown>)[key])
      );
    };

    inside.add(item);
    let result = true;
    if (isArray) {
      // An index, because an array can bring an iterator of its own.
      for (let index = 0; result && index < item.length; index += 1) {
        result = checkProperty(String(index));
      }
    } else {
      result = Object.keys(item).every(checkProperty);
    }
    inside.delete(item);
    if (result) passed.add(item);
    return result;
  };

  try {
    return check(value);
  } catch {
    // A proxy that throws, or nesting too deep to follow, which stops
    // `JSON.stringify` too.
    return false;
  }
}
isJSONValue.expectation = 'be a JSON value';
isJSONValue.jsonSchema = {};
