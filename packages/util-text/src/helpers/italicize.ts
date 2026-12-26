// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { italic } from '../_internal/ansi';
import { supportsAnsi } from '../_internal/supports-ansi';

/**
 * Returns the supplied string as italicized if ANSI escapes are supported.
 *
 * Use it for text that goes to a terminal or a browser console. Chromium
 * browsers get ANSI escapes, which show as stray characters in a page. Their
 * console applies them in the first argument of a call, or in one that a `%s`
 * there stands for.
 * @since 1.0.0
 * @category Text Processing
 * @param text The string to italicize.
 * @returns The italicized string, or `text` unchanged.
 * @example
 * ```ts
 * import { italicize } from '@openinf/util-text';
 *
 * console.log(`Expected ${italicize('string')}`);
 * // `string` in italics where ANSI escapes are supported
 * ```
 */
export function italicize(text: string): string {
  return supportsAnsi() ? italic(text) : text;
}
