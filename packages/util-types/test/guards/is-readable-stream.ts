// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isReadableStream } from '../../src/guards/is-readable-stream';

describe(isReadableStream.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [new ReadableStream(), new Response('a').body]) {
      assert.strictEqual(isReadableStream(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      Object.create(ReadableStream.prototype),
      { [Symbol.toStringTag]: 'ReadableStream' },
      ReadableStream.prototype,
      null,
      undefined,
      'a',
      [],
    ]) {
      assert.strictEqual(isReadableStream(value), false, typeof value);
    }
  });

  it('should refuse a copy of what a real one holds', () => {
    const state = Object.getOwnPropertyDescriptors(new ReadableStream());
    assert.strictEqual(
      isReadableStream(Object.defineProperties({}, state)),
      false
    );
    for (const prototype of [null, { locked: 0 }]) {
      const copy: unknown = Object.create(prototype, state);
      assert.strictEqual(isReadableStream(copy), false);
    }
    assert.strictEqual(
      isReadableStream(new (class extends ReadableStream<string> {})()),
      true
    );
  });

  it('should refuse a proxy that answers for a real one', () => {
    const real = new ReadableStream();
    const fake = new Proxy(
      {},
      { get: (_, key) => Reflect.get(real, key, real) as unknown }
    );
    assert.strictEqual(isReadableStream(fake), false);
    assert.strictEqual(isReadableStream(new Proxy(real, {})), false);
  });

  it('should refuse an object that inherits from a revoked proxy', () => {
    const { proxy, revoke } = Proxy.revocable({}, {});
    const value: unknown = Object.create(proxy);
    revoke();
    assert.strictEqual(isReadableStream(value), false);
  });
});
