// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import * as utilArray from '../src/index';

describe('index', () => {
  it('should export every public guard and helper as a function', () => {
    const names = [
      'isHomogeneousArray',
      'equateValues',
      'isArrayLike',
      'isBigInt64Array',
      'isBigUint64Array',
      'isFloat16Array',
      'isFloat32Array',
      'isFloat64Array',
      'isInt16Array',
      'isInt32Array',
      'isInt8Array',
      'isTypedArray',
      'isUint16Array',
      'isUint32Array',
      'isUint8Array',
      'isUint8ClampedArray',
      'arrayOf',
      'arraysEqual',
      'assocIndexOf',
      'contains',
      'copyArray',
      'grep',
      'indexInArray',
      'join',
      'map',
      'merge',
      'pushIfUnique',
      'spliceOne',
      'toArray',
      'isEmptyArray',
      'isNonEmptyArray',
    ] as const;

    for (const name of names) {
      assert.strictEqual(typeof utilArray[name], 'function');
    }
  });

  it('should agree with its exports on a representative value', () => {
    assert.strictEqual(utilArray.isArrayLike([1, 2, 3]), true);
    assert.deepStrictEqual(utilArray.toArray('a'), ['a']);
    assert.strictEqual(utilArray.arraysEqual([1, 2], [1, 2]), true);
  });
});
