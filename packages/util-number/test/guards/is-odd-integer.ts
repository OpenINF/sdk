// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isOddInteger } from '../../src/guards/is-odd-integer';

describe(isOddInteger.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [1, -1, 7]) {
      assert.strictEqual(isOddInteger(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      0,
      2,
      2.5,
      NaN,
      Infinity,
      '1',
      1n,
      null,
      undefined,
      'x',
      {},
      [],
      () => {},
    ]) {
      assert.strictEqual(isOddInteger(value), false, typeof value);
    }
  });
});
