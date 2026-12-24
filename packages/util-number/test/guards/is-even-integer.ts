// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isEvenInteger } from '../../src/guards/is-even-integer';

describe(isEvenInteger.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [0, -0, 2, -4, 2 ** 60]) {
      assert.strictEqual(isEvenInteger(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      1,
      -1,
      2.5,
      NaN,
      Infinity,
      '2',
      2n,
      null,
      undefined,
      'x',
      {},
      [],
      () => {},
    ]) {
      assert.strictEqual(isEvenInteger(value), false, typeof value);
    }
  });
});
