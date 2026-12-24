// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('isBrowser', () => {
  const load = (): boolean => {
    const id = require.resolve('../../src/helpers/is-browser');
    delete require.cache[id];
    return (require(id) as { isBrowser: boolean }).isBrowser;
  };

  it('should be true only where there is a page', () => {
    assert.strictEqual(load(), false);
    const host = globalThis as { window?: unknown };
    try {
      host.window = {};
      assert.strictEqual(load(), false);
      host.window = { document: {} };
      assert.strictEqual(load(), true);
    } finally {
      delete host.window;
    }
  });
});
