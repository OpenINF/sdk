// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * Reaches a module built into Node.js, Deno or Bun without importing it. A
 * static import of one stops the whole package from being bundled for a
 * browser, even for a caller who never uses the part that needs it.
 * @private
 * @param id The module's name, with its `node:` prefix.
 * @returns The module, or `undefined` where the host has none.
 */
export function _hostModule<T>(id: string): Partial<T> | undefined {
  try {
    // Read by quoted name, since a minifier that renames properties renames
    // any it has no declaration for.
    const host = globalThis as unknown as {
      process?: { getBuiltinModule?(id: string): Partial<T> | undefined };
    };
    return host['process']?.['getBuiltinModule']?.(id);
  } catch {
    return undefined;
  }
}
