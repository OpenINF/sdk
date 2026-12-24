// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isNonEmptyObject } from '../../src/guards/is-non-empty-object';

describe(isNonEmptyObject.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [
      { a: 1 },
      [1],
      Object.create({ a: 1 }),
      { a: undefined },
    ]) {
      assert.strictEqual(isNonEmptyObject(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      {},
      [],
      Object.create(null),
      { [Symbol()]: 1 },
      null,
      undefined,
      'a',
      1,
    ]) {
      assert.strictEqual(isNonEmptyObject(value), false, typeof value);
    }
  });
});
