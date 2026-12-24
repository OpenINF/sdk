// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isJSONString } from '../../src/guards/is-json-string';

describe(isJSONString.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of ['{}', '[1,2]', 'null', '1', '"a"', ' true ']) {
      assert.strictEqual(isJSONString(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      '',
      '{a:1}',
      'undefined',
      '[1,]',
      1,
      null,
      undefined,
      {},
      [],
    ]) {
      assert.strictEqual(isJSONString(value), false, typeof value);
    }
  });
});
