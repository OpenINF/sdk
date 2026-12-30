// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { inspect } from 'node:util';

import { curlyQuote } from '@openinf/util-text';

import { _getReceivedSubMsg } from '../../src/_internal/_get-received-sub-msg';

// Assertions match on the rendered value only, never the surrounding quote
// characters, which are curly or straight depending on the locale.
describe('_getReceivedSubMsg', () => {
  it('should render primitives without mangling them', () => {
    // An unconditional .slice(1, -1) would strip the first and last character
    // of every inspected value, rendering 42 as '' and true as 'ru'.
    assert.match(_getReceivedSubMsg(42), /42/);
    assert.match(_getReceivedSubMsg(true), /true/);
    assert.match(_getReceivedSubMsg(0), /0/);
    assert.match(_getReceivedSubMsg(-1.5), /-1\.5/);
  });

  it('should strip the surrounding quotes from a string', () => {
    assert.match(_getReceivedSubMsg('hi'), /hi/);
    assert.doesNotMatch(_getReceivedSubMsg('hi'), /'hi'/);
  });

  it('should render empty objects and arrays rather than emptying them', () => {
    // Unwrapping them like a placeholder would render both as nothing.
    assert.match(_getReceivedSubMsg({}), /\{\}/);
    assert.match(_getReceivedSubMsg([]), /\[\]/);
  });

  it('should unwrap the [Object] / [Array] depth placeholders', () => {
    assert.match(_getReceivedSubMsg({ a: 1 }), /Object/);
    assert.doesNotMatch(_getReceivedSubMsg({ a: 1 }), /\[Object\]/);
    assert.match(_getReceivedSubMsg([1, 2]), /Array/);
    assert.doesNotMatch(_getReceivedSubMsg([1, 2]), /\[Array\]/);
  });

  it('should not chop characters off Dates and RegExps', () => {
    assert.match(_getReceivedSubMsg(new Date(0)), /1970-01-01T00:00:00\.000Z/);
    assert.match(_getReceivedSubMsg(/re/), /\/re\//);
  });

  it('should keep an Error to a single line instead of its whole stack', () => {
    const msg = _getReceivedSubMsg(new Error('boom'));
    assert.match(msg, /Error: boom/);
    assert.doesNotMatch(msg, /\n/);
  });

  it('should name nullish values and functions directly', () => {
    assert.match(_getReceivedSubMsg(null), /null/);
    assert.match(_getReceivedSubMsg(undefined), /undefined/);
    assert.match(
      _getReceivedSubMsg(function namedFn() {
        /* no-op */
      }),
      /namedFn/
    );
  });

  it('should describe a function without a usable name by its type', () => {
    const anonymous = _getReceivedSubMsg(() => {
      /* no-op */
    });
    assert.match(anonymous, /Received type .function. /);
    assert.doesNotMatch(anonymous, /function ..$/);

    class Numbered {}
    Object.defineProperty(Numbered, 'name', { value: 5 });
    assert.match(_getReceivedSubMsg(Numbered), /Received type .function. /);
  });

  it('should name an object whose own description is no use', () => {
    const quoted = (text: string): string => `. Received ${curlyQuote(text)}`;
    assert.strictEqual(
      _getReceivedSubMsg(new ReadableStream()),
      quoted('ReadableStream')
    );
    const throws = {
      [inspect.custom]: () => {
        throw new Error('no description');
      },
    };
    assert.strictEqual(_getReceivedSubMsg(throws), quoted('Object'));
  });

  it('should describe a function that refuses to be read', () => {
    const { proxy, revoke } = Proxy.revocable(() => 0, {});
    revoke();
    assert.match(_getReceivedSubMsg(proxy), /Received type .function/);
  });

  it('should keep a long string on one line, and its characters whole', () => {
    const lines = _getReceivedSubMsg(`a\n${'b'.repeat(100)}`);
    assert.match(lines, /a\\nb+/);
    assert.ok(!lines.includes('\n'));
    assert.ok(_getReceivedSubMsg(`${'a'.repeat(24)}😀bcd`).isWellFormed());
  });
});
