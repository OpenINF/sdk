// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { _stringifyValue } from '../../src/_internal/_stringify-value';

describe(_stringifyValue.name, () => {
  it('should tell a string from the number or bigint it spells', () => {
    assert.strictEqual(_stringifyValue('4'), "'4'");
    assert.strictEqual(_stringifyValue(4), '4');
    assert.strictEqual(_stringifyValue(4n), '4n');
  });

  it('should show an empty string and a negative zero', () => {
    assert.strictEqual(_stringifyValue(''), "''");
    assert.strictEqual(_stringifyValue(-0), '-0');
  });

  it('should keep a long string on one line', () => {
    const long = 'word\n'.repeat(100);
    assert.strictEqual(
      _stringifyValue(long),
      `'${long.replaceAll('\n', '\\n')}'`
    );
  });

  it('should show the end of a very long string', () => {
    const long = 'a'.repeat(10_001);
    assert.strictEqual(_stringifyValue(`${long}x`), `'${long}x'`);
  });

  it('should leave every other value as it was', () => {
    assert.strictEqual(_stringifyValue(null), 'null');
    assert.strictEqual(_stringifyValue(true), 'true');
    assert.strictEqual(_stringifyValue(Symbol('s')), 'Symbol(s)');
    assert.strictEqual(_stringifyValue({ a: 1 }), '{"a":1}');
  });

  it('should show an array as it is written', () => {
    assert.strictEqual(_stringifyValue([]), '[]');
    assert.strictEqual(_stringifyValue([null]), '[ null ]');
    assert.strictEqual(_stringifyValue(['1', 1, [2]]), "[ '1', 1, [ 2 ] ]");
  });

  it('should show every element of a long array or collection', () => {
    const long = Array.from({ length: 101 }, (_, index) => index);
    const changed = long.with(100, 200);
    for (const make of [
      (from: number[]) => from,
      (from: number[]) => new Set(from),
      (from: number[]) => new Map(from.map((entry) => [entry, entry])),
      (from: number[]) => Uint8Array.from(from),
      (from: number[]) => Uint8Array.from(from).buffer,
      (from: number[]) => Buffer.from(from),
      (from: number[]) => ({ nested: Uint8Array.from(from) }),
    ]) {
      assert.notStrictEqual(
        _stringifyValue(make(long)),
        _stringifyValue(make(changed)),
        String(make)
      );
    }
  });

  it('should tell a typed array from its element', () => {
    assert.strictEqual(
      _stringifyValue(Uint8Array.of(1)),
      'Uint8Array(1) [ 1 ]'
    );
  });

  it('should show a property of an array inside an object', () => {
    assert.strictEqual(
      _stringifyValue({ a: Object.assign([1], { b: 2 }) }),
      '{ a: [ 1, b: 2 ] }'
    );
  });

  it('should show a property named by a symbol', () => {
    const key = Symbol('a');
    for (const nest of [
      (value: unknown) => value,
      (value: unknown) => ({ value }),
    ]) {
      assert.match(_stringifyValue(nest({ [key]: 7 })), /Symbol\(a\)\]?: 7/);
    }
  });

  it('should show the milliseconds of a date', () => {
    assert.strictEqual(
      _stringifyValue(new Date(1)),
      '1970-01-01T00:00:00.001Z'
    );
    assert.strictEqual(_stringifyValue(new Date(NaN)), 'Invalid Date');
  });

  it('should tell a boxed primitive from the primitive', () => {
    assert.strictEqual(_stringifyValue(Object(1)), '[Number: 1]');
    assert.strictEqual(_stringifyValue(Object('a')), "[String: 'a']");
    assert.strictEqual(_stringifyValue(Object(false)), '[Boolean: false]');
    assert.strictEqual(_stringifyValue(Object(1n)), '[BigInt: 1n]');
  });

  it('should not misstate what an object holds', () => {
    assert.strictEqual(_stringifyValue({ a: NaN }), '{ a: NaN }');
    assert.strictEqual(_stringifyValue({ a: -0 }), '{ a: -0 }');
    assert.strictEqual(_stringifyValue({ a: undefined }), '{ a: undefined }');
    assert.strictEqual(_stringifyValue({ a: 1n }), '{ a: 1n }');
    assert.strictEqual(
      _stringifyValue({ a: { b: new Map([[1, 2]]) } }),
      '{ a: { b: Map(1) { 1 => 2 } } }'
    );
    assert.match(_stringifyValue({ toJSON: () => 1 }), /toJSON/);
  });

  it('should show what a collection holds', () => {
    assert.strictEqual(_stringifyValue(new Set([1])), 'Set(1) { 1 }');
  });

  it('should show an object that String gives no text for', () => {
    assert.match(_stringifyValue({ toString: () => '' }), /toString/);
  });

  it('should keep the text that an object has of its own', () => {
    assert.strictEqual(_stringifyValue(new TypeError('a')), 'TypeError: a');
    assert.strictEqual(_stringifyValue(/a/g), '/a/g');
  });

  it('should describe a function that String cannot convert', () => {
    const named = Object.setPrototypeOf(function named() {}, null) as unknown;
    assert.match(_stringifyValue(named), /^\[Function.*named\]/);
  });

  it('should not go by the tag that an object gives itself', () => {
    const tagged = (value: object, get: () => unknown): object =>
      Object.defineProperty(value, Symbol.toStringTag, { get });
    const named = { toString: () => 'named value' };
    const throws = (): never => {
      throw new Error('no tag');
    };
    assert.strictEqual(_stringifyValue(tagged(named, throws)), 'named value');
    assert.match(
      _stringifyValue(tagged(new Date(5), () => 'Object')),
      /1970-01-01T00:00:00\.005Z/
    );
  });

  it('should show an object that contains itself', () => {
    const value: Record<string, unknown> = {};
    value['self'] = value;
    assert.match(_stringifyValue(value), /Circular/);
  });
});
