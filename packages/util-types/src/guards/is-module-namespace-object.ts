// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _isModule, isObjectLike, type Guard } from '@openinf/util-core';

/**
 * Detects whether `value` is classified as a `Module` namespace object.
 * Where the host has `node:util`, this asks it, and the answer is certain.
 * Elsewhere, as in a browser, it is a tag-and-shape heuristic. That avoids
 * calling ordinary getters, but a carefully constructed object or proxy can
 * produce false positives, and a genuine one given another
 * `Symbol.toStringTag` is refused. Do not use it as a security boundary.
 * @since 2.0.0
 * @category Exotic Objects
 * @param value The value to identify.
 * @returns `true` if `value` is a `Module`; else, `false`.
 * @example
 * ```ts
 * import { isModuleNamespaceObject } from '@openinf/util-types';
 *
 * import * as path from 'node:path';
 *
 * isModuleNamespaceObject(path); // ↪ true
 *
 * isModuleNamespaceObject({ ...path }); // ↪ false
 * ```
 */
export function isModuleNamespaceObject(value: unknown): boolean {
  return isObjectLike(value) && _isModule(value);
}
(isModuleNamespaceObject as Guard).expectation = 'be a module namespace object';
