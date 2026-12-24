// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _slotCheck } from './_slot-check';

const hasSource = _slotCheck(RegExp, 'source', 'get', 'isRegExp');
const regExpPrototype = RegExp.prototype;

/**
 * Checks for the internal slots of a regular expression.
 * @private
 * @param value The value to check.
 * @returns Whether it is a regular expression.
 */
export function _isRegExp(value: unknown): boolean {
  // The getter accepts its own prototype, which has no slots.
  return value !== regExpPrototype && hasSource(value);
}
