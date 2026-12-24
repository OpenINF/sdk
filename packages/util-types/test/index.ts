// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import * as utilTypes from '../src/index';

describe('index', () => {
  it('should export every public guard and helper as a function', () => {
    const names = [
      'canBeHeldWeakly',
      'isAnyArrayBuffer',
      'isArgumentsObject',
      'isArrayBuffer',
      'isArrayBufferView',
      'isArrayIterator',
      'isAsyncDisposableStack',
      'isAsyncFunction',
      'isAsyncGenerator',
      'isAsyncGeneratorFunction',
      'isAsyncIterable',
      'isBigInt64Array',
      'isBigIntObject',
      'isBigUint64Array',
      'isBlob',
      'isBooleanObject',
      'isBoxedPrimitive',
      'isDataView',
      'isDate',
      'isDetachedArrayBuffer',
      'isDisposableStack',
      'isEmptyMap',
      'isEmptySet',
      'isExternal',
      'isFile',
      'isFinalizationRegistry',
      'isFloat16Array',
      'isFloat32Array',
      'isFloat64Array',
      'isFormData',
      'isGeneratorFunction',
      'isGeneratorObject',
      'isGrowableSharedArrayBuffer',
      'isHTMLElement',
      'isInt16Array',
      'isInt32Array',
      'isInt8Array',
      'isIterable',
      'isIterator',
      'isIteratorHelper',
      'isJSONValue',
      'isMap',
      'isMapIterator',
      'isModuleNamespaceObject',
      'isNativeError',
      'isNonEmptyMap',
      'isNonEmptySet',
      'isNumberObject',
      'isPromise',
      'isProxy',
      'isRawJSON',
      'isReadableStream',
      'isRegExp',
      'isRegExpStringIterator',
      'isResizableArrayBuffer',
      'isSet',
      'isSetIterator',
      'isSharedArrayBuffer',
      'isStringIterator',
      'isStringObject',
      'isSymbolObject',
      'isTypedArray',
      'isURL',
      'isURLSearchParams',
      'isUint16Array',
      'isUint32Array',
      'isUint8Array',
      'isUint8ClampedArray',
      'isWeakMap',
      'isWeakRef',
      'isWeakSet',
      'isWebAssemblyCompiledModule',
      'isWritableStream',
    ] as const;

    for (const name of names) {
      assert.strictEqual(typeof utilTypes[name], 'function');
    }
  });

  it('should agree with its exports on a representative value', () => {
    assert.strictEqual(utilTypes.isDate(new Date()), true);
    assert.strictEqual(utilTypes.isMap(new Map()), true);
    assert.strictEqual(utilTypes.isPromise(Promise.resolve()), true);
  });
});
