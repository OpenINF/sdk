// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isNonNegative } from '../../src/guards/is-non-negative';

describe(isNonNegative.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [0, -0, 1.5, Infinity]) {
      assert.strictEqual(isNonNegative(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      -1,
      -0.1,
      NaN,
      '0',
      0n,
      null,
      undefined,
      'x',
      {},
      [],
      () => {},
    ]) {
      assert.strictEqual(isNonNegative(value), false, typeof value);
    }
  });
});
