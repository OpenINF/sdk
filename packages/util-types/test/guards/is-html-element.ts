// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isHTMLElement } from '../../src/guards/is-html-element';

describe(isHTMLElement.name, () => {
  it('should refuse anything else', () => {
    for (const value of [
      { nodeType: 1 },
      { [Symbol.toStringTag]: 'HTMLElement' },
      null,
      undefined,
      'a',
      [],
    ]) {
      assert.strictEqual(isHTMLElement(value), false, typeof value);
    }
  });

  it('should find the class when the page has one, or gets one later', () => {
    class HTMLElement {
      readonly #title = '';
      public get title(): string {
        return this.#title;
      }
    }
    const host = globalThis as { HTMLElement?: unknown };
    host.HTMLElement = HTMLElement;
    try {
      assert.strictEqual(isHTMLElement(new HTMLElement()), true);
      assert.strictEqual(isHTMLElement(HTMLElement.prototype), false);
      assert.strictEqual(isHTMLElement({ title: '' }), false);
    } finally {
      delete host.HTMLElement;
    }
  });
});
