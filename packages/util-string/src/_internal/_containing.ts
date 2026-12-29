// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * The regular expression for a string that contains another one, for a JSON
 * Schema. Node.js 22 has no `RegExp.escape`.
 * @private
 * @param substring The string to look for.
 * @returns The source of the regular expression.
 */
export function _containing(substring: string): string {
  return substring.replace(/[$()*+./?[\\\]^{|}]/g, String.raw`\$&`);
}
