// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _matchesBrandShape } from './_matches-brand-shape';
import { _tagTester } from './_tag-tester';

const { apply } = Reflect;
const { getPrototypeOf } = Object;
const { toStringTag } = Symbol;
// oxlint-disable-next-line typescript/unbound-method -- invoked with captured Reflect.apply.
const objectToString = Object.prototype.toString;
// oxlint-disable-next-line typescript/unbound-method -- invoked with captured Reflect.apply.
const functionToString = Function.prototype.toString;
const objectFunctionString = apply(functionToString, Object, []);
const hasClassifyingSlot = [
  'Arguments',
  'Error',
  'Boolean',
  'Number',
  'String',
  'Date',
  'RegExp',
].map((name) => _tagTester(name));
const isModuleNamespace = _tagTester('Module');

/**
 * The shared plain-object check used by object guards and graph copying.
 * @private
 * @param value The value to inspect.
 * @returns Whether the value has an ordinary object prototype and slots.
 */
export function _isPlainObject(
  value: unknown
): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const proto: unknown = getPrototypeOf(value);
  if (proto !== null) {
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
    !hasClassifyingSlot.some((hasSlot) => hasSlot(value)) &&
    !_matchesBrandShape('Arguments', value) &&
    !isModuleNamespace(value)
  );
}
