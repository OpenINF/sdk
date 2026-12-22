// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Keeps the util.types.isWebAssemblyCompiledModule that Node.js no longer has.

import { _tagTester, isObjectLike } from '@openinf/util-core';

/**
 * Detects whether `value` is a compiled
 * [`WebAssembly.Module`](https://mdn.io/WebAssembly/Module) instance.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @param value The value to identify.
 * @returns `true` if `value` is a `WebAssembly.Module`; else, `false`.
 * @example
 * ```ts
 * import { isWebAssemblyCompiledModule } from '@openinf/util-types';
 *
 * // The bytes of a module are not yet a module; compiling them with
 * // `new WebAssembly.Module(bytes)` gives one, for which this is `true`.
 * const bytes = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]);
 *
 * isWebAssemblyCompiledModule(bytes); // ↪ false
 * isWebAssemblyCompiledModule({}); // ↪ false
 * ```
 */
export function isWebAssemblyCompiledModule(value: unknown): boolean {
  return isObjectLike(value) && _tagTester('WebAssembly.Module')(value);
}
