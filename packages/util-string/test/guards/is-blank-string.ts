// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isBlankString } from '../../src/guards/is-blank-string';

describe(isBlankString.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of ['', ' ', '\t\r\n\u00A0\uFEFF']) {
      assert.strictEqual(isBlankString(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      'a',
      ' a ',
      '\u200B',
      0,
      new String(''),
      null,
      undefined,
      [],
      {},
    ]) {
      assert.strictEqual(isBlankString(value), false, typeof value);
    }
  });
});
