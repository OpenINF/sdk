// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hasArgumentsShape } from './_is-arguments';
import { _isError } from './_is-error';
import { _isModule } from './_is-module';
import { _isRegExp } from './_is-reg-exp';
import { _slotCheck } from './_slot-check';

const { apply } = Reflect;
const { getPrototypeOf } = Object;
const { toStringTag } = Symbol;
// oxlint-disable-next-line typescript/unbound-method -- invoked with captured Reflect.apply.
const objectToString = Object.prototype.toString;
// oxlint-disable-next-line typescript/unbound-method -- invoked with captured Reflect.apply.
const functionToString = Function.prototype.toString;
const objectFunctionString = apply(functionToString, Object, []);
const objectPrototype = Object.prototype;
const classifiedBySlot = [
  _isError,
  _isRegExp,
  _isModule,
  _slotCheck(Boolean, 'valueOf', 'value', 'isBooleanObject'),
  _slotCheck(Number, 'valueOf', 'value', 'isNumberObject'),
  _slotCheck(String, 'valueOf', 'value', 'isStringObject'),
  _slotCheck(Date, 'getTime', 'value', 'isDate'),
];

/**
 * The shared plain-object check used by object guards and graph copying.
 * @private
 * @param value The value to inspect.
 * @returns Whether the value has an ordinary object prototype and slots.
 */
export function _isPlainObject(
  value: unknown
): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  try {
    if (Array.isArray(value)) return false;
    const proto: unknown = getPrototypeOf(value);
    if (proto !== null && proto !== objectPrototype) {
      const ctor = Object.hasOwn(proto as object, 'constructor')
        ? (proto as { constructor: unknown }).constructor
        : undefined;
      // Reading a function's source is only for another realm's `Object`.
      if (
        ctor !== Object &&
        (typeof ctor !== 'function' ||
          apply(functionToString, ctor, []) !== objectFunctionString)
      ) {
        return false;
      }
    }
    if (!(toStringTag in value)) {
      return apply(objectToString, value, []) === '[object Object]';
    }
    // An arguments object has no slot to test, and its tag check reads the tag
    // it was given, so its shape is what tells it apart once it has one.
    return (
      !classifiedBySlot.some((hasSlot) => hasSlot(value)) &&
      !_hasArgumentsShape(value)
    );
  } catch {
    // A revoked proxy, or one with a trap that throws.
    return false;
  }
}
