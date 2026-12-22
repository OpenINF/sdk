// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { red } from '../_internal/ansi';
import { supportsAnsi } from '../_internal/supports-ansi';

/**
 * Returns the supplied string as red colored if ANSI escapes are supported.
 * @since 1.0.0
 * @category Text Processing
 * @param text The string to colorize.
 * @returns The red colored string, or `text` unchanged.
 * @example
 * ```ts
 * import { redden } from '@openinf/util-text';
 *
 * console.error(redden('failed'));
 * // red on a terminal that takes ANSI escapes; plain `failed` elsewhere
 * ```
 */
export function redden(text: string): string {
  return supportsAnsi() ? red(text) : text;
}
