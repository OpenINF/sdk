/// <reference lib="dom" />

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import * as assertions from '../../packages/assert/dist/esm/index.mjs';
import * as types from '../../packages/util-types/dist/esm/index.mjs';
import * as util from '../../packages/util/dist/esm/index.mjs';

const frame = document.createElement('iframe');
document.body.append(frame);
const otherPage = frame.contentWindow as Window & typeof globalThis;

const values: Record<string, unknown> = {
  'a blob': new Blob(['a']),
  'a body': document.body,
  'a collection': document.getElementsByTagName('*'),
  'a document': document,
  'a form': new FormData(),
  'a list of nodes': document.querySelectorAll('*'),
  'a navigator': navigator,
  'a signal': new AbortController().signal,
  'a stream': new ReadableStream(),
  'a style': document.body.style,
  'a text node': document.createTextNode('a'),
  'a window': window,
  'an address': new URL('https://example.com/'),
  'an element': document.createElement('div'),
  'an event': new Event('a'),
  'an exception': new DOMException('a'),
  'another page': otherPage,
  "another page's element": otherPage.document.createElement('div'),
  "another page's error": new otherPage.Error('a'),
  "another page's exception": new otherPage.DOMException('a'),
};

describe('in a page', () => {
  it('should tell elements from the rest', () => {
    assert.strictEqual(types.isHTMLElement(values['an element']), true);
    assert.strictEqual(types.isHTMLElement(document.body), true);
    assert.strictEqual(types.isHTMLElement(values['a text node']), false);
    assert.strictEqual(types.isHTMLElement(document), false);
  });

  it('should answer with a boolean for what only a page has', () => {
    const guards = Object.entries({
      ...util,
      ...types,
      ...assertions,
    }).filter(
      ([, value]) => typeof value === 'function' && 'expectation' in value
    ) as [string, (value: unknown) => unknown][];
    assert.ok(guards.length > 100);

    for (const [name, guard] of guards)
      for (const [kind, value] of Object.entries(values))
        assert.strictEqual(typeof guard(value), 'boolean', `${name}: ${kind}`);
  });

  it('should describe what only a page has when an assertion fails', () => {
    for (const [kind, value] of Object.entries(values))
      assert.throws(
        () => assertions.assertValue(util.isString, value),
        { name: 'AssertionError' },
        kind
      );
  });

  it('should show the reason of an error inside another value', () => {
    const inner = new RangeError('the reason');
    for (const value of [{ inner }, [inner]])
      assert.throws(
        () => assertions.assertValue(util.isString, value),
        /RangeError: the reason/
      );
  });

  it('should keep the stack of a copied error', () => {
    const error = new Error('a');
    assert.ok(error.stack);
    assert.strictEqual(assertions.copyError(error).stack, error.stack);
  });
});
