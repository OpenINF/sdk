// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isNonEmptyMap } from '../../src/guards/is-non-empty-map';

describe(isNonEmptyMap.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [new Map([['a', 1]])]) {
      assert.strictEqual(isNonEmptyMap(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      new Map(),
      Object.defineProperty(new Map(), 'size', { value: 1 }),
      new Set(),
      Object.create(Map.prototype),
      { size: 0 },
      { size: 1 },
      [],
      null,
      undefined,
    ]) {
      assert.strictEqual(isNonEmptyMap(value), false, typeof value);
    }
  });
});
