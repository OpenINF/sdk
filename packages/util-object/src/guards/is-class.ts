// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { AnyConstructor, Guard } from '@openinf/util-core';

import { isConstructor } from './is-constructor';

/**
 * Detects whether `value` was written as a `class`.
 *
 * A built-in such as `Map` and a constructor written as a `function` are not.
 * Use {@link isConstructor} for anything that works with `new`.
 * @since 3.0.0
 * @category Fundamental Objects
 * @param value The value to identify.
 * @returns `true` if `value` is a class; else, `false`.
 * @example
 * ```ts
 * import { isClass } from '@openinf/util-object';
 *
 * isClass(class {}); // ↪ true
 *
 * isClass(Map); // ↪ false
 *
 * isClass(function () {}); // ↪ false
 * ```
 */
export function isClass(value: unknown): value is AnyConstructor {
  if (typeof value !== 'function') return false;
  // A class cannot have its `prototype` replaced, and a `function` can. A method
  // that happens to be named `class` starts the same way, but `new` refuses it.
  if (Object.getOwnPropertyDescriptor(value, 'prototype')?.writable !== false) {
    return false;
  }
  // The source of a decorated class starts with its decorators.
  return (
    /^(?:class|@)/.test(Function.prototype.toString.call(value)) &&
    isConstructor(value)
  );
}
(isClass as Guard).expectation = 'be a class';
