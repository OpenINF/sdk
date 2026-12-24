// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isPropertyKey } from '../../src/guards/is-property-key';

describe(isPropertyKey.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of ['', 'a', 0, NaN, Symbol()]) {
      assert.strictEqual(isPropertyKey(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [null, undefined, 1n, true, {}, [], new String('a')]) {
      assert.strictEqual(isPropertyKey(value), false, typeof value);
    }
  });
});
