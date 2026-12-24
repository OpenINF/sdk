// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * Captures the getter that reads how many entries a collection holds.
 * @private
 * @param constructor The collection's constructor.
 * @returns A function that reads the size of an instance.
 */
export function _sizeOf<T extends object>(constructor: {
  prototype: T;
}): (value: T) => number {
  // oxlint-disable-next-line typescript/unbound-method -- invoked with captured Reflect.apply.
  const get = Object.getOwnPropertyDescriptor(constructor.prototype, 'size')
    ?.get as (this: unknown) => number;
  const { apply } = Reflect;
  return (value) => apply(get, value, []);
}
