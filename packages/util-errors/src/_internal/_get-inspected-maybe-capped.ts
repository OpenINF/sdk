// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Node.js

import { _inspect } from '@openinf/util-core';
import { curlyQuote, ellipsify } from '@openinf/util-text';

/**
 * Renders `value` for inclusion in an error message, truncating anything
 * longer than `maxLen`.
 *
 * `util.inspect` wraps strings in quotes, which would be redundant inside a
 * message that already quotes the value. Those are stripped, but only for
 * strings: slicing unconditionally would eat real characters from every other
 * type, rendering `42` as `''` and `true` as `'ru'`.
 * @param value The value to render.
 * @param maxLen The maximum length before the rendering is ellipsified.
 * @returns The quoted, possibly truncated rendering.
 */
export function getInspectedMaybeCapped(
  value: unknown,
  maxLen: number
): string {
  // Without the limit a long string is split into quoted lines joined by `+`.
  const raw = _inspect(value, { breakLength: Infinity, colors: false });
  let inspected = typeof value === 'string' ? raw.slice(1, -1) : raw;
  if (inspected.length > maxLen) {
    // Not in the middle of a character that takes two code units.
    const end =
      maxLen - Number(/[\uD800-\uDBFF]/.test(inspected.charAt(maxLen - 1)));
    inspected = ellipsify(inspected.slice(0, end));
  }
  return curlyQuote(inspected);
}
