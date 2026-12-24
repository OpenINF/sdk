// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Missing from Node.js

import {
  _globals,
  _slotCheck,
  isObjectLike,
  type Guard,
} from '@openinf/util-core';

const hasSlot = _slotCheck(_globals['AsyncDisposableStack'], 'disposed', 'get');

/**
 * Detects whether `value` is
 * an [`AsyncDisposableStack`](https://mdn.io/Global_Objects/AsyncDisposableStack), the asynchronous counterpart of a `DisposableStack`, section 27.4 of the specification.
 *
 * The check asks for the internal slots only `AsyncDisposableStack` gives an object,
 * through a probe that leaves the value as it found it, so an object carrying
 * `Symbol.toStringTag` does not pass. In a runtime without `AsyncDisposableStack`,
 * nothing does.
 * @since 3.0.0
 * @category Control Abstraction Objects
 * @param value The value to identify.
 * @returns `true` if `value` is an `AsyncDisposableStack`; else, `false`.
 * @example
 * ```ts
 * import { isAsyncDisposableStack } from '@openinf/util-types';
 *
 * isAsyncDisposableStack(new AsyncDisposableStack()); // ↪ true
 *
 * isAsyncDisposableStack({}); // ↪ false
 * ```
 */
export function isAsyncDisposableStack(value: unknown): boolean {
  return isObjectLike(value) && hasSlot(value);
}
(isAsyncDisposableStack as Guard).expectation =
  'be an AsyncDisposableStack object';
