// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { supportsAnsi } from '../../src/_internal/supports-ansi';

const CHROME =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const EDGE = `${CHROME} Edg/143.0.0.0`;
const FIREFOX =
  'Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0';
const SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15';
const CHROME_ON_IOS =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.0.0 Mobile/15E148 Safari/604.1';

function answerWith(globals: { navigator: unknown; process: unknown }) {
  const originals = Object.keys(globals).map(
    (key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const
  );
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  try {
    return supportsAnsi();
  } finally {
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
}

function browser(userAgent: string | undefined, process?: unknown): boolean {
  return answerWith({ navigator: { userAgent }, process });
}

function terminal(isTTY: boolean, env: Record<string, string>): boolean {
  return answerWith({
    navigator: { userAgent: CHROME },
    process: {
      env,
      platform: 'linux',
      stdout: { isTTY },
      versions: { node: '24.0.0' },
    },
  });
}

describe(supportsAnsi.name, () => {
  it('should say true in a Chromium browser', () => {
    assert.strictEqual(browser(CHROME), true);
    assert.strictEqual(browser(EDGE), true);
    assert.strictEqual(browser(CHROME.replace('Chrome/', 'Chromium/')), true);
  });

  it('should say false in every other browser', () => {
    assert.strictEqual(browser(FIREFOX), false);
    assert.strictEqual(browser(SAFARI), false);
    assert.strictEqual(browser(CHROME_ON_IOS), false);
  });

  it('should say true for the process a bundler puts in', () => {
    assert.strictEqual(browser(CHROME, { env: {} }), true);
    assert.strictEqual(
      browser(CHROME, { browser: true, env: {}, version: '', versions: {} }),
      true
    );
  });

  it('should say false where there is no user agent to go by', () => {
    assert.strictEqual(browser(undefined), false);
    assert.strictEqual(
      answerWith({ navigator: undefined, process: undefined }),
      false
    );
  });

  it('should go by the terminal, not the navigator, in Node.js', () => {
    assert.strictEqual(terminal(true, { TERM: 'xterm-256color' }), true);
    assert.strictEqual(terminal(true, { TERM: 'dumb' }), false);
    assert.strictEqual(terminal(true, {}), false);
    assert.strictEqual(terminal(false, { TERM: 'xterm-256color' }), false);
  });
});
