// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { hasUnicode } from '../_internal/has-unicode';
import { UnicodeEscapes } from '../types';

/**
 * Returns the supplied string as ellipsified if Unicode is supported.
 * @since 1.0.0
 * @category Text Processing
 * @param text The string to ellipsify.
 * @returns `text` followed by `…`, or by `...` where Unicode is not
 * supported.
 * @example
 * ```ts
 * import { ellipsify } from '@openinf/util-text';
 *
 * console.log(ellipsify('Loading'));
 * // Loading…, or Loading... where Unicode is not supported
 * ```
 */
export function ellipsify(text: string): string {
  return `${text}${hasUnicode() ? UnicodeEscapes.ellipsis : '...'}`;
}
