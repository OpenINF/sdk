// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isFile } from '../../src/guards/is-file';

describe(isFile.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [new File([], 'a')]) {
      assert.strictEqual(isFile(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      Object.create(File.prototype),
      { [Symbol.toStringTag]: 'File' },
      File.prototype,
      null,
      undefined,
      'a',
      [],
    ]) {
      assert.strictEqual(isFile(value), false, typeof value);
    }
  });
});
