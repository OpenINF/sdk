// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _issuesOf } from '@openinf/util-core';
import type { Validator } from '@openinf/util-core';
import { curlyQuote } from '@openinf/util-text';

/** How many parts a message names. The rest are only said to be there. */
const MAX_SHOWN = 3;

/** The most characters to show of the way to a part, or of what it has to be. */
const MAX_LENGTH = 100;

const PREFIX = 'Expected value to ';

function shorten(text: string): string {
  return text.length > MAX_LENGTH ? `${text.slice(0, MAX_LENGTH)}...` : text;
}

/**
 * Writes the way to a part as code would reach it.
 * @param path The keys that lead to it.
 * @returns The way, such as `tags[0]` or `author.name`.
 */
function pathOf(path: readonly PropertyKey[]): string {
  let written = '';
  for (const key of path) {
    if (
      typeof key === 'string' &&
      /^[\p{ID_Start}$_][\p{ID_Continue}$]*$/u.test(key)
    ) {
      written += written === '' ? key : `.${key}`;
    } else {
      // Written as JSON, a key cannot break the line it is shown on.
      const quoted = JSON.stringify(String(key));
      written += `[${typeof key === 'string' ? quoted : quoted.slice(1, -1)}]`;
    }
  }
  return written;
}

/**
 * Says which parts of a refused value are wrong.
 * @private
 * @param validator The validator that refused it.
 * @param value The value.
 * @returns The parts, in parentheses after a space, or an empty string if the
 * validator is not made from others or the value cannot be taken apart.
 */
export function _describeIssues(validator: Validator, value: unknown): string {
  try {
    const shown: string[] = [];
    for (const { message, path } of _issuesOf(validator, value)) {
      // The message already says what the value as a whole has to be.
      if (path.length === 0) continue;
      if (shown.length === MAX_SHOWN) {
        shown.push('and more');
        break;
      }
      shown.push(
        `${curlyQuote(shorten(pathOf(path)))} has to ${shorten(message.slice(PREFIX.length))}`
      );
    }
    return shown.length > 0 ? ` (${shown.join('; ')})` : '';
  } catch {
    // Reading a hostile value again can throw, and the caller still has to
    // throw its own error.
    return '';
  }
}
