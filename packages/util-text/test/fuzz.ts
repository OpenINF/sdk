// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Generated input rather than chosen examples. A failure prints the smallest
// input that causes it, and the seed to repeat it with.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import fc from 'fast-check';

import { mdCodeSpans2html } from '../src/index';

const markdown = fc
  .array(
    fc.oneof(
      fc.constantFrom('`', '``', '\\', '<b>', '&', '"', ' ', '\n'),
      fc.string({ unit: 'grapheme', maxLength: 4 })
    ),
    { maxLength: 30 }
  )
  .map((parts) => parts.join(''));

describe(`${mdCodeSpans2html.name}, on generated Markdown`, () => {
  it('should leave no markup inside a code element', () => {
    fc.assert(
      fc.property(markdown, (text) => {
        // Without a `<` in the input, every one in the output is a tag this
        // function wrote, so what is between two of them is a span's text.
        const html = mdCodeSpans2html(text.replaceAll('<', '>'));

        for (const [, inside = ''] of html.matchAll(/<code>([^<]*)<\/code>/g)) {
          assert.doesNotMatch(inside, /[<>"]|&(?!(?:amp|lt|gt|quot);)/);
        }
        assert.doesNotMatch(
          html.replaceAll(/<code>[^<]*<\/code>/g, ''),
          /</,
          'every tag should be half of a pair'
        );
      })
    );
  });

  it('should escape whatever is put in a span', () => {
    fc.assert(
      fc.property(
        fc.string({ unit: 'grapheme', minLength: 1 }).map((text) =>
          // A backtick would end the span, and spaces and line breaks are
          // normalized.
          text.replaceAll(/[`\s]/g, '<')
        ),
        (inside) => {
          const escaped = inside
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;');

          assert.strictEqual(
            mdCodeSpans2html(`a \`${inside}\` b`),
            `a <code>${escaped}</code> b`
          );
        }
      )
    );
  });

  it('should leave text without a backtick as it is', () => {
    fc.assert(
      fc.property(markdown, (text) => {
        const plain = text.replaceAll('`', '');
        assert.strictEqual(mdCodeSpans2html(plain), plain);
      })
    );
  });
});
