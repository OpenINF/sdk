// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _globals, _hostCheck, _slotCheck } from '@openinf/util-core';

/**
 * Creates a check for an object of the host's, such as a `Blob`, by a method or
 * getter that throws for anything else.
 *
 * The constructor is looked up when a value is first checked, not when this
 * module loads. Node.js loads its implementation of some of these only when the
 * name is first read, which takes longer than loading this whole package, and a
 * test environment may define them later.
 * @private
 * @param name The name of the constructor on the global object.
 * @param key The method or getter.
 * @param kind Which of the two it is.
 * @returns The check. Where the host has no such object, it says `false`.
 */
export function _hostObjectCheck(
  name: string,
  key: string,
  kind: 'value' | 'get'
): (value: unknown) => boolean {
  let check: ((value: unknown) => boolean) | undefined;
  return (value) => {
    if (value === null || typeof value !== 'object') return false;
    if (check === undefined) {
      const constructor = _globals[name];
      if (constructor === undefined) return false;
      // `has` insists on being given a name to look for.
      const probe = _slotCheck(constructor, key, kind, '', ['']);
      // Node.js keeps what some of these hold under symbols. A proxy can answer
      // for those, and they can be copied to an object without the methods.
      const isProxy = _hostCheck('isProxy');
      check =
        isProxy === undefined
          ? probe
          : (item) => {
              try {
                return (
                  !isProxy(item) &&
                  Object.prototype.isPrototypeOf.call(
                    constructor.prototype,
                    item as object
                  ) &&
                  probe(item)
                );
              } catch {
                // Its prototype chain ends in a proxy that was revoked.
                return false;
              }
            };
    }
    return check(value);
  };
}
