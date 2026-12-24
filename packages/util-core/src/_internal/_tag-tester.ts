// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _getPropertyDescriptor } from './_get-property-descriptor';

// For the built-ins whose internal slots the language gives no way to ask about
// without changing the value. The answers are classification heuristics, not
// proof of a brand. See the README of `@openinf/util-types` for the boundary.

const { apply } = Reflect;
const { hasOwn } = Object;
const { toStringTag } = Symbol;
// oxlint-disable-next-line typescript/unbound-method -- invoked with captured Reflect.apply.
const objectToString = Object.prototype.toString;

/**
 * Creates a built-in tester, supplementing Underscore's tag comparison with a
 * descriptor-based check of the object's shape.
 * @private
 * @param name The name of the type.
 * @param hasShape Checks an object with the right tag for what else one has.
 * @returns The `tagTester` function.
 */
export function _tagTester(
  name: string,
  hasShape: (value: object) => boolean
): (value: unknown) => boolean {
  const tag = '[object ' + name + ']';
  return function (value: unknown): boolean {
    try {
      if (
        value === null ||
        (typeof value !== 'object' && typeof value !== 'function')
      ) {
        return false;
      }
      const descriptor = _getPropertyDescriptor(value, toStringTag);
      if (
        descriptor !== undefined &&
        (!hasOwn(descriptor, 'value') ||
          typeof descriptor.value !== 'string' ||
          descriptor.enumerable ||
          descriptor.writable)
      ) {
        return false;
      }
      // Read a tag's data descriptor directly, never its getter. Arguments have
      // a legacy intrinsic tag when no string-valued custom tag is present.
      const actualTag =
        descriptor !== undefined
          ? '[object ' + descriptor.value + ']'
          : name === 'Arguments'
            ? apply(objectToString, value, [])
            : undefined;
      return actualTag === tag && hasShape(value);
    } catch {
      // A revoked proxy or throwing proxy trap is not a recognized type.
      return false;
    }
  };
}
