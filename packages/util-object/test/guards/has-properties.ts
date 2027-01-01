// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  clean,
  isAny,
  isObject,
  isString,
  optional,
  toStandardSchema,
} from '@openinf/util-core';

import { hasProperties } from '../../src/guards/has-properties';

const isNumberGuard = (v: unknown): v is number => typeof v === 'number';
const isUndefinedGuard = (v: unknown): v is undefined => v === undefined;

describe(hasProperties.name, () => {
  const isPoint = hasProperties({ x: isNumberGuard, y: isNumberGuard });

  it('should return true when every property satisfies its validator', () => {
    assert.strictEqual(isPoint({ x: 1, y: 2 }), true);
  });

  it('should return false when a property fails its validator', () => {
    assert.strictEqual(isPoint({ x: 1, y: 'nope' }), false);
  });

  it('should return false when a property is missing', () => {
    assert.strictEqual(isPoint({ x: 1 }), false);
  });

  it('should distinguish a missing property from one containing undefined', () => {
    const hasOptionalValue = hasProperties({ value: isUndefinedGuard });

    assert.strictEqual(hasOptionalValue({ value: undefined }), true);
    assert.strictEqual(hasOptionalValue({}), false);
  });

  it('should let a property with an optional guard be left out', () => {
    const hasOptionalX = hasProperties({ x: optional(isNumberGuard) });

    assert.strictEqual(hasOptionalX({}), true);
    assert.strictEqual(hasOptionalX({ x: undefined }), true);
    assert.strictEqual(hasOptionalX({ x: 1 }), true);
    assert.strictEqual(hasOptionalX({ x: null }), false);
    assert.strictEqual(hasOptionalX(Object.create({ x: 'nope' })), false);
    assert.strictEqual(hasOptionalX(null), false);
  });
  it('should say that a property that may be left out can be undefined', () => {
    const optionalNumber = Object.assign(
      (v: unknown): v is number => typeof v === 'number',
      { isOptional: true as const }
    );
    const hasOptionalX = hasProperties({ x: optionalNumber });
    const point: unknown = {};

    assert.ok(hasOptionalX(point));
    // @ts-expect-error The property may be missing, so it is not a number yet.
    const x: number = point.x;
    assert.strictEqual(x, undefined);
  });

  it('should say so when only one of two possible guards allows it', () => {
    const optionalNumber = Object.assign(
      (v: unknown): v is number => typeof v === 'number',
      { isOptional: true as const }
    );
    const hasX = hasProperties({
      x: optionalNumber as typeof optionalNumber | typeof isNumberGuard,
    });
    const point: unknown = {};

    assert.ok(hasX(point));
    // @ts-expect-error The property may be missing, so it is not a number yet.
    const x: number = point.x;
    assert.strictEqual(x, undefined);
  });

  it('should look at no more validators than it has to', () => {
    const hasBoth = hasProperties({
      x: isNumberGuard,
      get y(): typeof isNumberGuard {
        throw new Error('This one is not needed');
      },
    });
    assert.strictEqual(hasBoth({ x: 'a', y: 1 }), false);
  });

  it('should ask for no property that every object has', () => {
    const guard = hasProperties({
      toString: isAny,
      constructor: isString,
      ['__proto__']: isObject,
    });
    const { $schema: _, ...rest } = toStandardSchema(guard)[
      '~standard'
    ].jsonSchema.input({ target: 'draft-07' });
    assert.strictEqual(guard({ constructor: 'a' }), true);
    assert.strictEqual(guard({}), false);
    assert.deepStrictEqual(rest, {
      type: 'object',
      properties: {
        toString: {},
        constructor: { type: 'string' },
        ['__proto__']: { type: ['object', 'array'] },
      },
      required: ['constructor'],
    });
  });

  it('should validate symbol-keyed properties', () => {
    const key = Symbol('value');
    const hasSymbolValue = hasProperties({ [key]: isNumberGuard });

    assert.strictEqual(hasSymbolValue({ [key]: 1 }), true);
    assert.strictEqual(hasSymbolValue({ [key]: 'one' }), false);
    assert.strictEqual(hasSymbolValue({}), false);
  });

  it('should return false for non-object-like values', () => {
    assert.strictEqual(isPoint(null), false);
    assert.strictEqual(isPoint(5), false);
  });

  it('should set a default expectation', () => {
    assert.strictEqual(isPoint.expectation, 'have specified properties');
  });

  it('should have clean leave out the rest of the environment', () => {
    const { env } = (globalThis as { process?: NodeJS.Process }).process ?? {};
    if (env === undefined) return;
    const [name] = Object.keys(env);
    const { value } = clean(hasProperties({ [name!]: isString }), env);
    assert.deepStrictEqual(value, { [name!]: env[name!] });
  });

  it('should have clean leave out what is not specified', () => {
    assert.deepStrictEqual(clean(isPoint, { x: 1, y: 2, z: 3 }), {
      value: { x: 1, y: 2 },
    });
  });
});
