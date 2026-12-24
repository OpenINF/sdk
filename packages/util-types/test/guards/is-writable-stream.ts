// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isWritableStream } from '../../src/guards/is-writable-stream';

describe(isWritableStream.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [new WritableStream()]) {
      assert.strictEqual(isWritableStream(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      Object.create(WritableStream.prototype),
      { [Symbol.toStringTag]: 'WritableStream' },
      WritableStream.prototype,
      null,
      undefined,
      'a',
      [],
    ]) {
      assert.strictEqual(isWritableStream(value), false, typeof value);
    }
  });

  it('should refuse a copy of what a real one holds', () => {
    const state = Object.getOwnPropertyDescriptors(new WritableStream());
    assert.strictEqual(
      isWritableStream(Object.defineProperties({}, state)),
      false
    );
    for (const prototype of [null, { locked: 0 }]) {
      const copy: unknown = Object.create(prototype, state);
      assert.strictEqual(isWritableStream(copy), false);
    }
    assert.strictEqual(
      isWritableStream(new (class extends WritableStream<string> {})()),
      true
    );
  });

  it('should refuse a proxy that answers for a real one', () => {
    const real = new WritableStream();
    const fake = new Proxy(
      {},
      { get: (_, key) => Reflect.get(real, key, real) as unknown }
    );
    assert.strictEqual(isWritableStream(fake), false);
    assert.strictEqual(isWritableStream(new Proxy(real, {})), false);
  });

  it('should refuse an object that inherits from a revoked proxy', () => {
    const { proxy, revoke } = Proxy.revocable({}, {});
    const value: unknown = Object.create(proxy);
    revoke();
    assert.strictEqual(isWritableStream(value), false);
  });
});
