// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Compile-time checks: a value that passed a validator has the type it was
// checked for, with no cast.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  validateArray,
  validateBoolean,
  validateBuffer,
  validateFunction,
  validateInt32,
  validateInteger,
  validateNumber,
  validateObject,
  validateOneOf,
  validateString,
  validateUint32,
} from '../../src/index';

function run(value: unknown): Record<string, () => unknown> {
  const strict = { nullable: false, allowArray: false, allowFunction: false };

  return {
    string: () => {
      validateString(value, 'value');
      return value.toUpperCase();
    },
    boolean: () => {
      validateBoolean(value, 'value');
      const narrowed: boolean = value;
      return narrowed;
    },
    number: () => {
      validateNumber(value, 'value');
      return value.toFixed(1);
    },
    int32: () => {
      validateInt32(value, 'value');
      return value.toFixed(0);
    },
    uint32: () => {
      validateUint32(value, 'value', false);
      return value.toFixed(0);
    },
    integer: () => {
      validateInteger(value, 'value');
      return value.toFixed(0);
    },
    array: () => {
      validateArray(value, 'value', 0);
      return value.length;
    },
    buffer: () => {
      validateBuffer(value, 'value');
      return value.byteLength;
    },
    function: () => {
      validateFunction(value, 'value');
      return value.length;
    },
    object: () => {
      validateObject(value, 'value', { ...strict, nullable: false });
      const narrowed: object = value;
      return typeof narrowed;
    },
    nullable: () => {
      validateObject(value, 'value', { ...strict, nullable: true });
      // @ts-expect-error `null` was allowed, so it is still possible.
      const narrowed: object = value;
      return narrowed;
    },
    oneOf: () => {
      validateOneOf(value, 'value', ['utf8', 'latin1']);
      const narrowed: 'utf8' | 'latin1' = value;
      return narrowed;
    },
  };
}

describe('validator types', () => {
  it('should let a validated value be used as what it was checked for', () => {
    assert.strictEqual(run('utf8')['string']?.(), 'UTF8');
    assert.strictEqual(run('utf8')['oneOf']?.(), 'utf8');
    assert.strictEqual(run(true)['boolean']?.(), true);
    assert.strictEqual(run(2.5)['number']?.(), '2.5');
    assert.strictEqual(run(2)['int32']?.(), '2');
    assert.strictEqual(run(2)['uint32']?.(), '2');
    assert.strictEqual(run(2)['integer']?.(), '2');
    assert.strictEqual(run([1])['array']?.(), 1);
    assert.strictEqual(run(new Uint8Array(4))['buffer']?.(), 4);
    assert.strictEqual(run((a: unknown) => a)['function']?.(), 1);
    assert.strictEqual(run({})['object']?.(), 'object');
    assert.strictEqual(run(null)['nullable']?.(), null);
  });

  it('should throw where the value is something else', () => {
    for (const [name, check] of Object.entries(run(Symbol('other')))) {
      assert.throws(check, { name: /^Invalid/ }, name);
    }
  });
});
