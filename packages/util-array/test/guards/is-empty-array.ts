// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isEmptyArray } from '../../src/guards/is-empty-array';

describe(isEmptyArray.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [[], new Array(0)]) {
      assert.strictEqual(isEmptyArray(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      [1],
      new Array(1),
      '',
      { length: 0 },
      new Uint8Array(),
      null,
      undefined,
    ]) {
      assert.strictEqual(isEmptyArray(value), false, typeof value);
    }
  });
});
