// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isNumericString } from '../../src/guards/is-numeric-string';

describe(isNumericString.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of ['0', '-1.5', ' 7 ', '1e3', '0xff', 'Infinity']) {
      assert.strictEqual(isNumericString(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      '',
      ' ',
      '1,000',
      '1n',
      'NaN',
      1,
      new String('1'),
      null,
      undefined,
      [],
      {},
    ]) {
      assert.strictEqual(isNumericString(value), false, typeof value);
    }
  });
});
