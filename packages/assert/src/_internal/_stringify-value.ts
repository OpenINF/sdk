// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _inspect } from '@openinf/util-core';

import { inspectValue } from '../helpers/inspect-value';
import { _exceedsDisplayBudget } from './_exceeds-display-budget';

// An assertion message is text, never markup: the angle brackets only set the
// placeholder apart. `safe` says so to the XSS lint, which takes them for HTML.
const UNAVAILABLE = /* safe */ '<unavailable value>';

/**
 * Describes a value for an assertion message. A primitive is written as it
 * would be in source, so that `'4'`, `4` and `4n` can be told apart, as can
 * `0` and `-0`. For anything else, `String` is tried first, then
 * JSON for an object it reports only as `[object Object]`. A value `String`
 * cannot convert, such as an object without a prototype or one whose
 * `toString` throws, is described by `inspectValue` instead, so describing a
 * value never throws in place of the assertion it is describing. An object
 * too big to show in full goes straight to `inspectValue`, which shows its
 * top level only: `String` of nested arrays and `JSON.stringify` both repeat
 * a shared object wherever it is reached. So does one with an enumerable
 * getter, which both of them would run, and which could answer with anything.
 * @private
 * @param value The value to describe.
 * @returns The description.
 */
export function _stringifyValue(value: unknown): string {
  if (typeof value === 'number') {
    return Object.is(value, -0) ? '-0' : String(value);
  }
  if (typeof value === 'bigint') return `${value}n`;
  if (typeof value === 'string') {
    // Without these limits a long string is split into lines joined by `+`, and
    // a very long one is cut short, which can hide the part that differs.
    return _inspect(value, {
      breakLength: Infinity,
      maxStringLength: Infinity,
    });
  }
  if (
    typeof value === 'object' &&
    _exceedsDisplayBudget(value, undefined, true)
  ) {
    try {
      return inspectValue(value, true);
    } catch {
      return UNAVAILABLE;
    }
  }
  try {
    const stringValue = String(value);
    if (stringValue !== '[object Object]') return stringValue;

    const jsonValue = JSON.stringify(value);
    return typeof jsonValue === 'string' ? jsonValue : stringValue;
  } catch {
    try {
      return inspectValue(value);
    } catch {
      return UNAVAILABLE;
    }
  }
}
