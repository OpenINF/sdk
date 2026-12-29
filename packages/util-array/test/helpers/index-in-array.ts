// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { indexInArray } from '../../src/helpers/index-in-array';

describe(indexInArray.name, () => {
  it('should return the index of the element when present', () => {
    assert.strictEqual(indexInArray(2, [1, 2, 3], 0), 1);
  });

  it('should return -1 when the element is absent', () => {
    assert.strictEqual(indexInArray(5, [1, 2, 3], 0), -1);
  });

  it('should return -1 for a nullish array', () => {
    assert.strictEqual(indexInArray(1, null, 0), -1);
    assert.strictEqual(indexInArray(1, undefined, 0), -1);
  });

  it('should respect the starting index', () => {
    assert.strictEqual(indexInArray(1, [1, 2, 1], 1), 2);
  });

  it('should search a readonly array', () => {
    const letters: readonly string[] = Object.freeze(['a', 'b']);
    assert.strictEqual(indexInArray('b', letters, 0), 1);
  });
});
