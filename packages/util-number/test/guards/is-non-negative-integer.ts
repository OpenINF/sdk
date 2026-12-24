// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isNonNegativeInteger } from '../../src/guards/is-non-negative-integer';

describe(isNonNegativeInteger.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [0, -0, 1, 2 ** 60]) {
      assert.strictEqual(isNonNegativeInteger(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      -1,
      0.5,
      NaN,
      Infinity,
      '0',
      0n,
      null,
      undefined,
      'x',
      {},
      [],
      () => {},
    ]) {
      assert.strictEqual(isNonNegativeInteger(value), false, typeof value);
    }
  });
});
