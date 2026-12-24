// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isURLSearchParams } from '../../src/guards/is-url-search-params';

describe(isURLSearchParams.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [
      new URLSearchParams(),
      new URL('https://example.com?a').searchParams,
    ]) {
      assert.strictEqual(isURLSearchParams(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      Object.create(URLSearchParams.prototype),
      { [Symbol.toStringTag]: 'URLSearchParams' },
      URLSearchParams.prototype,
      null,
      undefined,
      'a',
      [],
    ]) {
      assert.strictEqual(isURLSearchParams(value), false, typeof value);
    }
  });
});
