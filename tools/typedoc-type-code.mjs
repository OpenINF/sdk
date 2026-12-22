/**
 * @file Register `type-code.mjs` with TypeDoc, for every generated page.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/typedoc-type-code
 */

// What it does, and why, is written up in `type-code.mjs`, which holds no
// TypeDoc import so that its tests can load it on its own.

import { MarkdownPageEvent } from 'typedoc-plugin-markdown';

import { joinTypeCode } from './type-code.mjs';

/**
 * Registers the rewrite with TypeDoc.
 * @param {import('typedoc').Application} app The TypeDoc application.
 */
export function load(app) {
  app.renderer.on(MarkdownPageEvent.END, (page) => {
    if (typeof page.contents === 'string') {
      page.contents = joinTypeCode(page.contents);
    }
  });
}
