// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Adapted from Node.js

import { _inspect } from '@openinf/util-core';
import { hasOwn } from '@openinf/util-object';
import { curlyQuote } from '@openinf/util-text';

import { getInspectedMaybeCapped as _getInspectedMaybeCapped } from './_get-inspected-maybe-capped';

/**
 * The name that a function has of its own.
 * @param fn The function.
 * @returns The name, or `undefined` if it has none that names anything: an
 * anonymous function's is the empty string, and a class can declare a static
 * `name` that is not a string.
 */
function nameOf(fn: object): string | undefined {
  try {
    const name = hasOwn(fn, 'name') ? fn.name : undefined;
    return typeof name === 'string' && name !== '' ? name : undefined;
  } catch {
    // A revoked proxy.
    return undefined;
  }
}

/**
 * Describes an object by its type, or by its text if it is a Date or the like.
 * @param value The object.
 * @returns The description.
 */
function describeObject(value: object): string {
  const options = { depth: -1, colors: false };
  try {
    const inspected = _inspect(value, options);
    // What Node.js answers for a web stream at this depth.
    if (inspected !== 'undefined') return inspected;
  } catch {
    // The object describes itself with a method that throws.
  }
  return _inspect(value, { ...options, customInspect: false });
}

/**
 * Renders the ". Received ..." clause appended to a type/value error message.
 * @param value The value that was actually received.
 * @returns The clause, beginning with ". Received".
 */
export function _getReceivedSubMsg(value: unknown): string {
  let msg = '';
  const functionName = typeof value === 'function' ? nameOf(value) : undefined;
  if (value == null) {
    msg += `. Received ${curlyQuote(String(value))}`;
  } else if (functionName !== undefined) {
    msg += `. Received function ${curlyQuote(functionName)}`;
  } else if (typeof value === 'object') {
    // At `depth: -1`, a nested object or array inspects as the placeholder
    // `[Object]` / `[Array]`, and the brackets read badly inside a message
    // that already quotes the value. Unwrap only that placeholder form:
    // slicing unconditionally would empty out `{}` and `[]`, and chop the
    // first and last character off a Date, RegExp, or Error.
    const inspected = describeObject(value);
    const unwrapped = /^\[[^[\]]+\]$/.test(inspected)
      ? inspected.slice(1, -1)
      : inspected;
    // An Error inspects to its full stack trace; keep the message to one line.
    const newLineIndex = unwrapped.indexOf('\n');
    msg += `. Received ${curlyQuote(
      newLineIndex === -1 ? unwrapped : unwrapped.slice(0, newLineIndex)
    )}`;
  } else {
    msg +=
      `. Received type ${curlyQuote(typeof value)} ` +
      `(${_getInspectedMaybeCapped(value, 25)})`;
  }
  return msg;
}
