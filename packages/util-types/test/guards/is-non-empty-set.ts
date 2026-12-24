// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isNonEmptySet } from '../../src/guards/is-non-empty-set';

describe(isNonEmptySet.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [new Set(['a'])]) {
      assert.strictEqual(isNonEmptySet(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      new Set(),
      Object.defineProperty(new Set(), 'size', { value: 1 }),
      new Map(),
      Object.create(Set.prototype),
      { size: 0 },
      { size: 1 },
      [],
      null,
      undefined,
    ]) {
      assert.strictEqual(isNonEmptySet(value), false, typeof value);
    }
  });
});
