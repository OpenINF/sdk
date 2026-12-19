// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * Reads a table cell or heading the way a person wrote it: trimmed, and
 * without the backticks that mark it as code.
 * @param cell The text.
 * @returns The text without its code marks.
 */
export function unwrapCode(cell: string): string {
  const trimmed = cell.trim();
  return trimmed.length > 1 && trimmed.startsWith('`') && trimmed.endsWith('`')
    ? trimmed.slice(1, -1).trim()
    : trimmed;
}
