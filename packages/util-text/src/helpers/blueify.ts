// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { blue } from '../_internal/ansi';
import { supportsAnsi } from '../_internal/supports-ansi';

/**
 * Returns the supplied string as blue colored if ANSI escapes are supported.
 * @since 1.0.0
 * @category Text Processing
 * @param text The string to colorize.
 * @returns The blue colored string, or `text` unchanged.
 * @example
 * ```ts
 * import { blueify } from '@openinf/util-text';
 *
 * console.log(blueify('info'));
 * // blue on a terminal that takes ANSI escapes; plain `info` elsewhere
 * ```
 */
export function blueify(text: string): string {
  return supportsAnsi() ? blue(text) : text;
}
