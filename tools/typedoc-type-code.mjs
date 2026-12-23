/**
 * @file Correct every page TypeDoc generates.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/typedoc-type-code
 */

// What each correction does, and why, is written up in `type-code.mjs` and
// `default-values.mjs`, which hold no TypeDoc import so that their tests can
// load them on their own.

import { MarkdownPageEvent } from 'typedoc-plugin-markdown';

import { blankMissingDefaults } from './default-values.mjs';
import { joinTypeCode } from './type-code.mjs';

/**
 * Registers the corrections with TypeDoc.
 * @param {import('typedoc').Application} app The TypeDoc application.
 */
export function load(app) {
  app.renderer.on(MarkdownPageEvent.END, (page) => {
    if (typeof page.contents === 'string') {
      page.contents = blankMissingDefaults(joinTypeCode(page.contents));
    }
  });
}
