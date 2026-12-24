// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _getPropertyDescriptor } from './_get-property-descriptor';

const { hasOwn } = Object;

/**
 * Checks that an object has a method, its own or inherited, without running a
 * getter to find out.
 * @private
 * @param value The object to inspect.
 * @param key The method's name.
 * @returns Whether it has one.
 */
export function _hasMethod(value: object, key: PropertyKey): boolean {
  const descriptor = _getPropertyDescriptor(value, key);
  return (
    descriptor !== undefined &&
    hasOwn(descriptor, 'value') &&
    typeof descriptor.value === 'function'
  );
}
