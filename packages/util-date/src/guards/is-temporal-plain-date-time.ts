// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { isObjectLike, type Guard } from '@openinf/util-core';

import { _temporalCheck } from '../_internal/_temporal-check';

const hasSlot = _temporalCheck('PlainDateTime', 'day');

/**
 * Detects whether `value` is a
 * [`Temporal.PlainDateTime`](https://mdn.io/Global_Objects/Temporal/PlainDateTime),
 * a date and time with no time zone.
 *
 * The check is for the internal slots only `Temporal.PlainDateTime` gives an
 * object, so no other Temporal type passes, and neither does a look-alike
 * carrying `Symbol.toStringTag`. In a runtime without `Temporal`, nothing
 * does.
 * @since 3.0.0
 * @category Numbers and Dates
 * @param value The value to identify.
 * @returns `true` if `value` is a `Temporal.PlainDateTime`; else, `false`.
 * @example
 * ```ts
 * import { isTemporalPlainDateTime } from '@openinf/util-date';
 *
 * isTemporalPlainDateTime(Temporal.PlainDateTime.from('2026-09-16T12:30')); // ↪ true
 *
 * isTemporalPlainDateTime(new Date()); // ↪ false
 * ```
 */
export function isTemporalPlainDateTime(
  value: unknown
): value is Temporal.PlainDateTime {
  return isObjectLike(value) && hasSlot(value);
}
(isTemporalPlainDateTime as Guard).expectation = 'be a Temporal.PlainDateTime';
