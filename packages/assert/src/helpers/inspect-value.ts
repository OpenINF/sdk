// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _inspect } from '@openinf/util-core';

import {
  _exceedsDisplayBudget,
  DISPLAY_BUDGET,
} from '../_internal/_exceeds-display-budget';
import { _showTemporal } from '../_internal/_show-temporal';

export function inspectValue(
  val: unknown,
  // `getters: true` below runs getters, so one counts as over the budget.
  tooBig: boolean = _exceedsDisplayBudget(val, undefined, true)
): string {
  // The util.inspect default values could be changed. This makes sure the
  // error messages contain the necessary information nevertheless.
  const options = {
    compact: false,
    customInspect: false,
    // A value too big to show in full shows its top level only. Shown in
    // full, a graph reaching one object along many paths prints it along every
    // one of them, which takes exponentially more time and memory than the
    // graph itself.
    depth: tooBig ? 0 : 1000,
    maxArrayLength: tooBig ? DISPLAY_BUDGET : Infinity,
    // Assert compares only enumerable properties (with a few exceptions).
    showHidden: false,
    // Assert does not detect proxies currently.
    showProxy: false,
    sorted: true,
    // Inspect getters as we also check them when comparing entries.
    getters: true,
  };
  // A value too big is shown one level deep, so there is no use in looking.
  return tooBig
    ? _inspect(val, options)
    : _showTemporal(val, (shown) => _inspect(shown, options));
}
