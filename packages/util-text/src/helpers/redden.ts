// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { red } from '../_internal/ansi';
import { supportsAnsi } from '../_internal/supports-ansi';

/**
 * Returns the supplied string as red colored if ANSI escapes are supported.
 *
 * Use it for text that goes to a terminal or a browser console. Chromium
 * browsers get ANSI escapes, which show as stray characters in a page. Their
 * console applies them in the first argument of a call, or in one that a `%s`
 * there stands for.
 * @since 1.0.0
 * @category Text Processing
 * @param text The string to colorize.
 * @returns The red colored string, or `text` unchanged.
 * @example
 * ```ts
 * import { redden } from '@openinf/util-text';
 *
 * console.error(redden('failed'));
 * // red where ANSI escapes are supported; plain `failed` elsewhere
 * ```
 */
export function redden(text: string): string {
  return supportsAnsi() ? red(text) : text;
}
