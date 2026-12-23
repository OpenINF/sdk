// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Compile-time checks. Each guard has to narrow a value of unknown type to the
// object it detects, and, when it fails, has to leave every other type alone.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isPlainObject, type PlainObject } from '@openinf/util-object';

import * as t from '../../src/index';

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

function same<A, B>(_equal: Equal<A, B>): void {}

function checkNarrowing(value: unknown): void {
  if (t.isMap(value)) same<typeof value, Map<unknown, unknown>>(true);
  if (t.isSet(value)) same<typeof value, Set<unknown>>(true);
  if (t.isWeakMap(value)) void value.get({});
  if (t.isWeakSet(value)) void value.has({});
  if (t.isPromise(value)) same<typeof value, Promise<unknown>>(true);
  if (t.isRegExp(value)) same<typeof value, RegExp>(true);
  if (t.isNativeError(value)) same<typeof value, Error>(true);
  if (t.isArgumentsObject(value)) same<typeof value, IArguments>(true);
  if (t.isArrayBuffer(value)) same<typeof value, ArrayBuffer>(true);
  if (t.isSharedArrayBuffer(value)) {
    same<typeof value, SharedArrayBuffer>(true);
  }
  if (t.isAnyArrayBuffer(value)) void value.byteLength;
  if (t.isArrayBufferView(value)) same<typeof value, ArrayBufferView>(true);
  if (t.isDataView(value)) same<typeof value, DataView>(true);
  if (t.isUint8Array(value)) same<typeof value, Uint8Array>(true);
  if (t.isBigInt64Array(value)) same<typeof value, BigInt64Array>(true);
  if (t.isGeneratorObject(value)) void value.next();
  if (t.isGeneratorFunction(value)) void value().next();
  if (t.isAsyncGenerator(value)) void value.next();
  if (t.isAsyncGeneratorFunction(value)) void value().next();
  if (t.isWeakRef(value)) same<typeof value, WeakRef<WeakKey>>(true);
  if (t.isFinalizationRegistry(value)) value.unregister({});
  if (t.isBooleanObject(value))
    same<ReturnType<typeof value.valueOf>, boolean>(true);
  if (t.isNumberObject(value)) void value.toFixed();
  if (t.isStringObject(value)) void value.charAt(0);
  if (t.isSymbolObject(value)) void value.description;
  if (t.isBigIntObject(value)) void value.toLocaleString();
  if (t.isBoxedPrimitive(value)) void value.valueOf();
  if (isPlainObject(value)) {
    const plain: PlainObject = value;
    const entries: Record<string, unknown> = plain;
    void entries;
  }
}

function checkExtraProperty(sized: WeakMap<object, number> & { size: number }) {
  // A WeakMap can be given a property of its own, which stays usable.
  if (t.isWeakMap(sized)) sized.size.toFixed();
}

function checkExclusion(
  map: Map<string, number> | string,
  weakMap: Map<object, number> | WeakMap<object, number>,
  weakSet: Set<object> | WeakSet<object>,
  generator: Generator<number, void, string> | number[],
  boxed: number | Number | Date,
  settings: { depth: number } | string
): void {
  if (t.isMap(map)) same<typeof map, Map<string, number>>(true);
  else same<typeof map, string>(true);

  // A Map has every method of a WeakMap, so it must not be excluded as one.
  if (t.isWeakMap(weakMap)) void weakMap.get({});
  else if (t.isMap(weakMap)) void weakMap.size;

  if (t.isWeakSet(weakSet)) void weakSet.has({});
  else if (t.isSet(weakSet)) void weakSet.size;

  if (t.isGeneratorObject(generator)) void generator.next('go');
  else same<typeof generator, number[]>(true);

  if (!t.isNumberObject(boxed)) same<typeof boxed, number | Date>(true);

  // A class instance can have this type too, and it is not a plain object.
  if (!isPlainObject(settings)) {
    same<typeof settings, { depth: number } | string>(true);
  }
}

describe('guard types', () => {
  it('should narrow without excluding what the guard refuses', () => {
    assert.strictEqual(typeof checkNarrowing, 'function');
    assert.strictEqual(typeof checkExtraProperty, 'function');
    assert.strictEqual(typeof checkExclusion, 'function');
  });
});
