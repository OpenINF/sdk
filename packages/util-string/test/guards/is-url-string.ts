// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isURLString } from '../../src/guards/is-url-string';

describe(isURLString.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [
      'https://example.com',
      'mailto:a@example.com',
      'file:///a',
      'data:,x',
    ]) {
      assert.strictEqual(isURLString(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      '',
      '/a',
      'example.com',
      'https://',
      1,
      new URL('https://example.com'),
      null,
      undefined,
      [],
      {},
    ]) {
      assert.strictEqual(isURLString(value), false, typeof value);
    }
  });
});
