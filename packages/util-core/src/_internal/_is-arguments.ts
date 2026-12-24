// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hasMethod } from './_has-method';
import { _hostCheck } from './_slot-check';
import { _tagTester } from './_tag-tester';

const { getOwnPropertyDescriptor, hasOwn } = Object;
const { isSafeInteger } = Number;
const { iterator } = Symbol;

/**
 * Checks an object for the properties an arguments object is created with. They
 * can be forged, so this is a heuristic, not proof.
 * @private
 * @param value The object to inspect.
 * @returns Whether it has all of them.
 */
export function _hasArgumentsShape(value: object): boolean {
  const length = getOwnPropertyDescriptor(value, 'length');
  const callee = getOwnPropertyDescriptor(value, 'callee');
  return (
    typeof value === 'object' &&
    length !== undefined &&
    hasOwn(length, 'value') &&
    typeof length.value === 'number' &&
    isSafeInteger(length.value) &&
    length.value >= 0 &&
    !length.enumerable &&
    _hasMethod(value, iterator) &&
    callee !== undefined &&
    !callee.enumerable &&
    (hasOwn(callee, 'value')
      ? typeof callee.value === 'function'
      : typeof callee.get === 'function' && typeof callee.set === 'function')
  );
}

/**
 * Checks whether a value is an arguments object.
 * @private
 * @param value The value to check.
 * @returns Whether it is one.
 */
export const _isArguments: (value: unknown) => boolean =
  _hostCheck('isArgumentsObject') ??
  _tagTester('Arguments', _hasArgumentsShape);
