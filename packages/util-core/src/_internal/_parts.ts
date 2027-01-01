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

/** What a guard for a whole value is made from. */
type Inside =
  /** Guards for the same value, which all have to pass. */
  | { all: readonly Validator[] }
  /** Guards for the same value, of which one has to pass. */
  | { any: readonly Validator[] }
  /** Guards for what is at each key. */
  | { keys: readonly (readonly [PropertyKey, Validator])[] };

/**
 * Where a guard made from others keeps a function that says what it asks of a
 * value, whether or not it accepts it, or `undefined` when it has nothing to say
 * about what is inside. The CommonJS and the ESM build share this symbol and the
 * next one. A guard from one may be given to the other, and a field that nobody
 * asked for would otherwise stay in the data without anyone noticing.
 * @private
 */
export const _inside: unique symbol = /* @__PURE__ */ Symbol.for(
  '@openinf/util-core/inside'
);

/**
 * Where a guard keeps a function that turns a value into the one it is for.
 * @private
 */
export const _convert: unique symbol = /* @__PURE__ */ Symbol.for(
  '@openinf/util-core/convert'
);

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

/**
 * A validator made from others.
 * @private
 */
export type Composite = Validator & {
  [_joiner]?: 'and' | 'or';
  [_convert]?: (value: unknown) => unknown;
  [_inside]?: (value: unknown) => Inside | undefined;
  [_parts]?: (value: unknown) => Iterable<Part>;
  [_schemaIn]?: (target: string) => JsonSchema;
};
