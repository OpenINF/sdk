// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hostCheck } from './_slot-check';

type Predicate = (value: unknown) => boolean;

const { apply } = Reflect;
const { toStringTag } = Symbol;
const errorPrototype = Error.prototype;
// oxlint-disable-next-line typescript/unbound-method -- invoked with captured Reflect.apply.
const objectToString = Object.prototype.toString;
// oxlint-disable-next-line typescript/unbound-method -- invoked with captured Reflect.apply.
const isPrototypeOf = Object.prototype.isPrototypeOf;

/**
 * Checks for `[[ErrorData]]`, the internal slot of every native error.
 * @private
 * @param value The value to check.
 * @returns Whether it is an error.
 */
export const _isError: Predicate =
  // Read by a quoted name. A minifier that renames properties, such as Closure
  // Compiler's ADVANCED mode, renames any it has no declaration for, and a
  // renamed probe finds nothing, so the check would quietly fall back.
  (Error as ErrorConstructor & { isError?: Predicate })['isError'] ??
  // The Node.js 22 line has no Error.isError, but its util.types.isNativeError
  // asks V8 the same question, so a supported Node.js answers alike on every
  // line.
  _hostCheck('isNativeError') ??
  ((value) => {
    try {
      if (value === null || typeof value !== 'object') return false;
      // With no tag in the way, section 20.1.3.6 reports Error only for an
      // object with [[ErrorData]], across realms, which is Error.isError's
      // question. Only a proxy trap can forge it.
      if (!(toStringTag in value)) {
        return apply(objectToString, value, []) === '[object Error]';
      }
      // A tag hides that classification. Like SES's error-like check, fall
      // back to local error ancestry, which a forged prototype can fool.
      return apply(isPrototypeOf, errorPrototype, [value]);
    } catch {
      return false;
    }
  });
