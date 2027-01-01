// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _isPlainObject } from './_is-plain-object';

/**
 * Whether an object only holds data, so that a new object with the same fields
 * can stand in for it. In Node.js, `process.env` has a class of its own and
 * would pass for an instance of one.
 * @private
 * @param value The value to inspect.
 * @returns Whether it is a plain object or the environment of the process.
 */
export function _isDataObject(value: unknown): value is object {
  if (_isPlainObject(value)) return true;
  // Read every time, since a program can put another object in its place.
  const { process } = globalThis as { process?: { env?: unknown } };
  return typeof value === 'object' && value !== null && value === process?.env;
}
