// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Missing from Node.js

import {
  _globals,
  _slotCheck,
  isObjectLike,
  type Guard,
} from '@openinf/util-core';

// Unregistering a symbol that nothing was registered with removes nothing.
const hasSlot = _slotCheck(
  _globals['FinalizationRegistry'],
  'unregister',
  'value',
  '',
  [Symbol('unregistered')]
);

/**
 * Detects whether `value` is
 * a [`FinalizationRegistry`](https://mdn.io/Global_Objects/FinalizationRegistry), which asks to be told when a value is collected, section 26.2 of the specification.
 *
 * The check asks for the internal slots only `FinalizationRegistry` gives an object,
 * through a probe that leaves the value as it found it, so an object carrying
 * `Symbol.toStringTag` does not pass. In a runtime without `FinalizationRegistry`,
 * nothing does.
 * @since 3.0.0
 * @category Managing Memory
 * @param value The value to identify.
 * @returns `true` if `value` is a `FinalizationRegistry`; else, `false`.
 * @example
 * ```ts
 * import { isFinalizationRegistry } from '@openinf/util-types';
 *
 * isFinalizationRegistry(new FinalizationRegistry(() => {})); // ↪ true
 *
 * isFinalizationRegistry({}); // ↪ false
 * ```
 */
export function isFinalizationRegistry(
  value: unknown
): value is FinalizationRegistry<unknown> {
  return isObjectLike(value) && hasSlot(value);
}
(isFinalizationRegistry as Guard).expectation =
  'be a FinalizationRegistry object';
