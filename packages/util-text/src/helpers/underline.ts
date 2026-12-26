// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { underline as underlineSgr } from '../_internal/ansi';
import { supportsAnsi } from '../_internal/supports-ansi';

/**
 * Returns the supplied string as underlined if ANSI escapes are supported.
 *
 * Use it for text that goes to a terminal or a browser console. Chromium
 * browsers get ANSI escapes, which show as stray characters in a page. Their
 * console applies them in the first argument of a call, or in one that a `%s`
 * there stands for.
 * @since 1.0.0
 * @category Text Processing
 * @param text The string to underline.
 * @returns The underlined string, or `text` unchanged.
 * @example
 * ```ts
 * import { underline } from '@openinf/util-text';
 *
 * console.log(underline('Usage'));
 * // underlined where ANSI escapes are supported; plain `Usage` elsewhere
 * ```
 */
export function underline(text: string): string {
  return supportsAnsi() ? underlineSgr(text) : text;
}
