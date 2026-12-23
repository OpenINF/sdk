// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Node.js. Copyright Joyent, Inc. and other Node contributors.

import { assert } from '@openinf/assert';
import { curlyQuote } from '@openinf/util-text';

import { NodeTypeError } from '../abstractions/node-type-error';

/**
 * Thrown in case a required argument of an API was not passed.
 *
 * This is only used for strict compliance with the API specification (which in
 * some cases may accept `func(undefined)` but not `func()`). In most native
 * Node.js APIs, `func(undefined)` and `func()` are treated identically, and
 * `InvalidArgTypeError` may be used instead.
 * @since 1.0.0
 * @category Fundamental Objects
 * @see [`ERR_MISSING_ARGS`](https://nodejs.org/api/errors.html#ERR_MISSING_ARGS) in the Node.js documentation
 */
export class MissingArgsError extends NodeTypeError {
  /**
   * Creates a `MissingArgsError`.
   * @param args The names of the missing arguments. An array lists
   * alternatives, any one of which would do, and reads as `"a" or "b"`. No
   * name, and no array, may be empty.
   */
  public constructor(...args: (string | readonly string[])[]) {
    assert(args.length > 0, 'At least one argument needs to be specified');
    assert(
      args.every(
        (value) =>
          value.length > 0 && [value].flat().every((name) => name !== '')
      ),
      'Every argument needs a name'
    );
    let msg = 'The ';
    const len = args.length;
    const wrap = (a: string): string => curlyQuote(a);

    const names = args.map((value) =>
      typeof value === 'object'
        ? value.map(wrap).join(' or ')
        : wrap(String(value))
    );

    switch (len) {
      case 1:
        msg += `${names[0]} argument`;
        break;
      case 2:
        msg += `${names[0]} and ${names[1]} arguments`;
        break;
      default:
        msg += names.slice(0, len - 1).join(', ');
        msg += `, and ${names[len - 1]} arguments`;
        break;
    }

    super('ERR_MISSING_ARGS', `${msg} must be specified`, 'MissingArgsError');
  }
}
