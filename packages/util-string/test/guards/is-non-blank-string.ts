// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isNonBlankString } from '../../src/guards/is-non-blank-string';

describe(isNonBlankString.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of ['a', ' a ', '0']) {
      assert.strictEqual(isNonBlankString(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      '',
      ' ',
      '\n',
      1,
      new String('a'),
      null,
      undefined,
      [],
      {},
    ]) {
      assert.strictEqual(isNonBlankString(value), false, typeof value);
    }
  });
});
