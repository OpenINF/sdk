// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Validator } from '../types';

/**
 * What is wrong inside a value that a guard refused: a validator and what it
 * was given, with the key it is at, or none for the value itself.
 */
interface Part {
  key?: PropertyKey;
  validator: Validator;
  value: unknown;
}

/**
 * Where a guard made from others keeps a function that takes a refused value
 * apart, so that a report can say which part of it is wrong.
 * @private
 */
export const _parts: unique symbol = Symbol('parts');

/**
 * Where a guard made from several others keeps the word that joins what they
 * expect.
 * @private
 */
export const _joiner: unique symbol = Symbol('joiner');

/** A validator made from others. */
export type Composite = Validator & {
  [_joiner]?: 'and' | 'or';
  [_parts]?: (value: unknown) => Iterable<Part>;
};
