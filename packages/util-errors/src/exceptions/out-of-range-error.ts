// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Deno.
// https://github.com/denoland/deno_std/blob/main/node/_errors.ts

import { assert } from '@openinf/assert';
import { _inspect } from '@openinf/util-core';
import { curlyQuote } from '@openinf/util-text';

import { _addNumericalSeparator } from '../_internal/_add-numerical-separator';
import { NodeRangeError } from '../abstractions/node-range-error';

/**
 * Thrown in case a given value is out of the accepted range.
 * @since 3.0.0
 * @category Fundamental Objects
 * @see [`ERR_OUT_OF_RANGE`](https://nodejs.org/api/errors.html#ERR_OUT_OF_RANGE) in the Node.js documentation
 */
export class OutOfRangeError extends NodeRangeError {
  /**
   * Creates an `OutOfRangeError`.
   * @param str The name of the value, or the whole opening sentence when
   * `replaceDefaultBoolean` is set.
   * @param range The accepted range, as in `'>= 0 && <= 255'`.
   * @param input The value received.
   * @param replaceDefaultBoolean Whether `str` replaces the default opening,
   * `The value of "name" is out of range.`, rather than naming the value.
   */
  public constructor(
    str: string,
    range: string,
    input: unknown,
    replaceDefaultBoolean: boolean = false
  ) {
    assert(!!range, () => `Missing ${curlyQuote('range')} argument`);
    let msg = replaceDefaultBoolean
      ? str
      : `The value of ${curlyQuote(str)} is out of range.`;
    let received;
    if (
      typeof input === 'number' &&
      Number.isInteger(input) &&
      Math.abs(input) > 2 ** 32
    ) {
      received = _addNumericalSeparator(String(input));
    } else if (typeof input === 'bigint') {
      received = String(input);
      if (input > 2n ** 32n || input < -(2n ** 32n)) {
        received = _addNumericalSeparator(received);
      }
      received += 'n';
    } else {
      received = _inspect(input, { breakLength: Infinity });
    }
    msg += ` It must be ${range}. Received ${received}`;

    super('ERR_OUT_OF_RANGE', msg, 'OutOfRangeError');
  }
}
