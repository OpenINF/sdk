// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isNonEmptyArray } from '../../src/guards/is-non-empty-array';

describe(isNonEmptyArray.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [[1], [undefined], new Array(1)]) {
      assert.strictEqual(isNonEmptyArray(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      [],
      'a',
      { length: 1, 0: 1 },
      new Uint8Array(1),
      null,
      undefined,
    ]) {
      assert.strictEqual(isNonEmptyArray(value), false, typeof value);
    }
  });
});
