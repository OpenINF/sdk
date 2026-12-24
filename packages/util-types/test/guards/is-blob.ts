// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isBlob } from '../../src/guards/is-blob';

describe(isBlob.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [new Blob(), new File([], 'a')]) {
      assert.strictEqual(isBlob(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      Object.create(Blob.prototype),
      { [Symbol.toStringTag]: 'Blob' },
      Blob.prototype,
      null,
      undefined,
      'a',
      [],
    ]) {
      assert.strictEqual(isBlob(value), false, typeof value);
    }
  });

  it('should refuse a copy of what a real one holds', () => {
    const state = Object.getOwnPropertyDescriptors(new Blob());
    assert.strictEqual(isBlob(Object.defineProperties({}, state)), false);
    for (const prototype of [null, { size: 0 }]) {
      const copy: unknown = Object.create(prototype, state);
      assert.strictEqual(isBlob(copy), false);
    }
    assert.strictEqual(isBlob(new (class extends Blob {})()), true);
  });

  it('should refuse a proxy that answers for a real one', () => {
    const real = new Blob();
    const fake = new Proxy(
      {},
      { get: (_, key) => Reflect.get(real, key, real) as unknown }
    );
    assert.strictEqual(isBlob(fake), false);
    assert.strictEqual(isBlob(new Proxy(real, {})), false);
  });

  it('should refuse an object that inherits from a revoked proxy', () => {
    const { proxy, revoke } = Proxy.revocable({}, {});
    const value: unknown = Object.create(proxy);
    revoke();
    assert.strictEqual(isBlob(value), false);
  });
});
