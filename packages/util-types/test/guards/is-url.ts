// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isURL } from '../../src/guards/is-url';

describe(isURL.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [new URL('https://example.com')]) {
      assert.strictEqual(isURL(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      Object.create(URL.prototype),
      { [Symbol.toStringTag]: 'URL' },
      URL.prototype,
      null,
      undefined,
      'a',
      [],
    ]) {
      assert.strictEqual(isURL(value), false, typeof value);
    }
  });
});
