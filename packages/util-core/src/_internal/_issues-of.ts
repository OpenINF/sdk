// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { StandardIssue } from '../helpers/to-standard-schema';
import type { Validator } from '../types';
import { _expectationOf } from './_expectation-of';
import { _parts, type Composite } from './_parts';

/**
 * Finds what is wrong with a value that a validator refused. The issues come one
 * at a time, because every wrong part of a large value is one, and a caller that
 * shows only a few should not pay for the rest.
 * @private
 * @param validator The validator.
 * @param value The value.
 * @yields At least one issue, in the order the parts are checked.
 */
export function* _issuesOf(
  validator: Validator,
  value: unknown
): Generator<StandardIssue, void> {
  // The values that each validator is being asked about, so that one that
  // contains itself is not taken apart for ever.
  const inside = new Map<Validator, Set<unknown>>();

  function* collect(
    composite: Composite,
    held: unknown,
    path: readonly PropertyKey[]
  ): Generator<StandardIssue, void> {
    let isPartWrong = false;
    const values = inside.get(composite) ?? new Set();
    if (!values.has(held)) {
      inside.set(composite, values.add(held));
      for (const part of composite[_parts]?.(held) ?? []) {
        if (!part.validator(part.value)) {
          isPartWrong = true;
          const { key } = part;
          yield* collect(
            part.validator,
            part.value,
            key === undefined ? path : [...path, key]
          );
        }
      }
      values.delete(held);
    }
    if (!isPartWrong) {
      yield {
        message: `Expected value to ${_expectationOf(composite)}`,
        path,
      };
    }
  }

  yield* collect(validator, value, []);
}
