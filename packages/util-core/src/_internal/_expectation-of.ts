// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Validator } from '../types';
import { _joiner, type Composite } from './_parts';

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

/**
 * What a validator expects, as part of a longer sentence. An expectation joined
 * from several gets parentheses, unless the same word joins the rest too:
 * without them, `not be a string or be a number` would seem to allow a number.
 * @private
 * @param validator The validator.
 * @param joiner The word that joins the sentence it becomes part of, if any.
 * @returns Its expectation.
 */
export function _partialExpectationOf(
  validator: Validator,
  joiner?: 'and' | 'or'
): string {
  const own = (validator as Composite)[_joiner];
  const expectation = _expectationOf(validator);
  return own === undefined || own === joiner ? expectation : `(${expectation})`;
}

/**
 * Joins what several validators expect, for a guard made from them. One that
 * stands alone is all there is to say, so the guard then expects the same.
 * @private
 * @param guard The guard to describe.
 * @param validators The validators that it is made from.
 * @param joiner The word to put between them.
 */
export function _describeJoined(
  guard: Composite,
  validators: readonly Validator[],
  joiner: 'and' | 'or'
): void {
  const only: Composite | undefined =
    validators.length === 1 ? validators.at(0) : undefined;
  const joined = only === undefined ? joiner : only[_joiner];
  if (joined !== undefined) guard[_joiner] = joined;
  guard.expectation = () =>
    only === undefined
      ? validators
          .map((validator) => _partialExpectationOf(validator, joiner))
          .join(` ${joiner} `)
      : _expectationOf(only);
}
