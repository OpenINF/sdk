// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Validator } from '../types';

/**
 * What a validator expects, for the message of one that is made from it.
 * @private
 * @param validator The validator.
 * @returns Its expectation.
 */
export function _expectationOf(validator: Validator): string {
  return typeof validator.expectation === 'function'
    ? validator.expectation()
    : (validator.expectation ?? 'be valid');
}
