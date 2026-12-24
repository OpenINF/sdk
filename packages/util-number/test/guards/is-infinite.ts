// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isInfinite } from '../../src/guards/is-infinite';

describe(isInfinite.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [Infinity, -Infinity, 1 / 0]) {
      assert.strictEqual(isInfinite(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      0,
      NaN,
      Number.MAX_VALUE,
      'Infinity',
      null,
      undefined,
      'x',
      {},
      [],
      () => {},
    ]) {
      assert.strictEqual(isInfinite(value), false, typeof value);
    }
  });
});
