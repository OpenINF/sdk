// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hostCheck, isObjectLike, type Guard } from '@openinf/util-core';

import { _methodCheck } from '../_internal/_method-check';

const matches =
  _hostCheck('isMapIterator') ??
  _methodCheck('Map Iterator', ['next', Symbol.iterator]);

/**
 * Detects whether `value` is classified as a
 * [`Map Iterator`](https://mdn.io/Global_Objects/Map/@@iterator).
 * Where the host has `node:util`, this asks it, and the answer is certain.
 * Elsewhere, as in a browser, it is a tag-and-shape heuristic. That avoids
 * calling ordinary getters, but a carefully constructed object or proxy can
 * produce false positives, and a genuine one given another
 * `Symbol.toStringTag` is refused. Do not use it as a security boundary.
 * @since 2.0.0
 * @category Keyed Collections
 * @param value The value to identify.
 * @returns `true` if `value` is a `Map Iterator`; else, `false`.
 * @example
 * ```ts
 * import { isMapIterator } from '@openinf/util-types';
 *
 * isMapIterator(new Map().entries()); // ↪ true
 * isMapIterator(new Set().values()); // ↪ false
 * ```
 */
export function isMapIterator(value: unknown): boolean {
  return isObjectLike(value) && matches(value);
}
(isMapIterator as Guard).expectation = 'be a Map Iterator object';
