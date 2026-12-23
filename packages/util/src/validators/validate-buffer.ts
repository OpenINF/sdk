// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Node.js

import { isString } from '@openinf/util-core';
import { InvalidArgTypeError } from '@openinf/util-errors';

import { assertValue } from '../helpers/assert-value';

/**
 * Asserts that `buffer` is a `Buffer`, `TypedArray`, or `DataView`.
 *
 * The name is Node's, and so is its meaning: an argument called `buffer` is
 * any view over bytes rather than a `Buffer` in particular. `fs.read` and its
 * neighbors document theirs as `Buffer | TypedArray | DataView` and accept a
 * `Uint8Array`, and Node, Deno and Bun all implement this same check under
 * this same name. So does this. For the narrower question of whether a value
 * is a Node `Buffer` specifically, which is what unlocks methods like
 * `toString('utf8')` that a plain `Uint8Array` does not have, use `isBuffer`.
 *
 * A bare `ArrayBuffer` is refused either way. It holds the bytes but is not a
 * view onto them, and has no way to read one.
 *
 * Takes `unknown` rather than `Buffer`: the whole point is to check a value
 * whose type is not yet known, so requiring the caller to already have a
 * `Buffer` would defeat it.
 * @since 3.0.0
 * @category Structured Data
 * @param buffer The value to validate.
 * @param argName The argument name to report in the error message.
 * @throws {InvalidArgTypeError} if `buffer` is not buffer-like.
 * @example
 * ```ts
 * import { validateBuffer } from '@openinf/util';
 *
 * validateBuffer(new Uint8Array(4), 'data'); // passes
 *
 * try {
 *   validateBuffer(new ArrayBuffer(4), 'data');
 * } catch (error) {
 *   (error as { code?: string }).code; // ↪ 'ERR_INVALID_ARG_TYPE'
 * }
 * ```
 */
export function validateBuffer(
  buffer: unknown,
  argName: string = 'buffer'
): asserts buffer is ArrayBufferView {
  assertValue(isString, argName);
  if (!ArrayBuffer.isView(buffer)) {
    throw new InvalidArgTypeError(
      argName,
      ['Buffer', 'TypedArray', 'DataView'],
      buffer
    );
  }
}
