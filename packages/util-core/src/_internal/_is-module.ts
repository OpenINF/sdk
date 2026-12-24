// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hostCheck } from './_slot-check';
import { _tagTester } from './_tag-tester';

const { getOwnPropertyDescriptor, getPrototypeOf, hasOwn, isExtensible } =
  Object;
const { ownKeys } = Reflect;
const { toStringTag } = Symbol;

function hasModulePrototype(value: object): boolean {
  const prototype = getPrototypeOf(value) as object | null;
  if (prototype === null) return true;

  // Bun exposes module namespaces through a null-rooted prototype carrying a
  // non-enumerable __esModule accessor. Validate that complete visible shape
  // instead of relying on a Bun global or engine-specific import.
  const keys = ownKeys(prototype);
  if (
    getPrototypeOf(prototype) !== null ||
    keys.length !== 1 ||
    keys[0] !== '__esModule'
  ) {
    return false;
  }
  const descriptor = getOwnPropertyDescriptor(prototype, '__esModule');
  return (
    descriptor !== undefined &&
    !hasOwn(descriptor, 'value') &&
    typeof descriptor.get === 'function' &&
    typeof descriptor.set === 'function' &&
    !descriptor.enumerable &&
    !descriptor.configurable
  );
}

function hasModuleExports(value: object): boolean {
  const keys = ownKeys(value);
  let index = 0;
  while (index < keys.length) {
    const key = keys[index];
    index += 1;
    if (key === toStringTag) continue;
    if (typeof key !== 'string') return false;
    const descriptor = getOwnPropertyDescriptor(value, key);
    if (
      descriptor === undefined ||
      !hasOwn(descriptor, 'value') ||
      !descriptor.enumerable ||
      !descriptor.writable ||
      descriptor.configurable
    ) {
      return false;
    }
  }
  return true;
}

function hasModuleShape(value: object): boolean {
  const tag = getOwnPropertyDescriptor(value, toStringTag);
  return (
    hasModulePrototype(value) &&
    !isExtensible(value) &&
    tag !== undefined &&
    hasOwn(tag, 'value') &&
    tag.value === 'Module' &&
    !tag.enumerable &&
    !tag.writable &&
    !tag.configurable &&
    hasModuleExports(value)
  );
}

/**
 * Checks whether a value is a module namespace object.
 * @private
 * @param value The value to check.
 * @returns Whether it is one.
 */
export const _isModule: (value: unknown) => boolean =
  _hostCheck('isModuleNamespaceObject') ?? _tagTester('Module', hasModuleShape);
