// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { hasUnicode } from '../../src/_internal/has-unicode';

function answerWith(value: unknown): boolean {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'process');
  assert.ok(descriptor !== undefined);
  Object.defineProperty(globalThis, 'process', { configurable: true, value });
  try {
    return hasUnicode();
  } finally {
    Object.defineProperty(globalThis, 'process', descriptor);
  }
}

function host(platform: string, env: Record<string, string>): unknown {
  return { env, platform, versions: { node: '24.0.0' } };
}

describe(hasUnicode.name, () => {
  it('should say true in a browser, which has no process', () => {
    assert.strictEqual(answerWith(undefined), true);
  });

  it('should say true for the process a bundler puts in', () => {
    assert.strictEqual(answerWith({ env: {} }), true);
    assert.strictEqual(
      answerWith({ browser: true, env: {}, version: '', versions: {} }),
      true
    );
  });

  it('should go by the locale in a terminal', () => {
    assert.strictEqual(
      answerWith(host('linux', { LANG: 'en_US.UTF-8' })),
      true
    );
    assert.strictEqual(answerWith(host('darwin', { LANG: 'C' })), false);
    assert.strictEqual(answerWith(host('linux', {})), false);
    assert.strictEqual(
      answerWith(host('linux', { LANG: 'en_US.UTF-8', LC_ALL: 'C' })),
      false
    );
  });

  it('should say false on Windows', () => {
    assert.strictEqual(
      answerWith(host('win32', { LANG: 'en_US.UTF-8' })),
      false
    );
  });
});
