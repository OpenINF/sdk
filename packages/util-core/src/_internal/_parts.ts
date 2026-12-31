// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { JsonSchema, Validator } from '../types';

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

/**
 * The key under which a validator can say its JSON Schema in the version that is
 * asked for, where its `jsonSchema` is in only one. The CommonJS and the ESM
 * build share it, since a guard from one may be given to the other, and a schema
 * in the wrong version is wrong without anyone noticing.
 * @private
 */
export const _schemaIn: unique symbol = /* @__PURE__ */ Symbol.for(
  '@openinf/util-core/schemaIn'
);

/** A validator made from others. */
export type Composite = Validator & {
  [_joiner]?: 'and' | 'or';
  [_parts]?: (value: unknown) => Iterable<Part>;
  [_schemaIn]?: (target: string) => JsonSchema;
};
