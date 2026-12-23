// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Guard } from '@openinf/util-core';
import { isBigIntObject, isNumberObject } from '@openinf/util-number';
import { isBooleanObject, isSymbolObject } from '@openinf/util-object';
import { isStringObject } from '@openinf/util-string';

/**
 * A primitive wrapped by its object equivalent.
 * @since 3.0.0
 * @category Type Conversion
 */
export type BoxedPrimitive = object &
  // oxlint-disable-next-line typescript/no-wrapper-object-types -- the wrapper objects are what this names.
  (Boolean | Number | String | Symbol | BigInt);

/**
 * Detects whether `value` is a primitive wrapped by its object equivalent
 * (a.k.a. "boxed"). Except for `null` and `undefined`, all primitive values
 * have object equivalents that wrap their primitive value counterparts:
 *
 * - [`Boolean`](https://mdn.io/Global_Objects/Boolean)
 * - [`String`](https://mdn.io/Global_Objects/String)
 * - [`Number`](https://mdn.io/Global_Objects/Number)
 * - [`Symbol`](https://mdn.io/Global_Objects/Symbol)
 * - [`BigInt`](https://mdn.io/Global_Objects/BigInt)
 * @since 2.0.0
 * @category Type Conversion
 * @param value The value to identify.
 * @returns `true` if `value` is a boxed primitive; else, `false`.
 * @example
 * ```ts
 * import { isBoxedPrimitive } from '@openinf/util-types';
 *
 * isBoxedPrimitive(false); // ↪ false
 *
 * isBoxedPrimitive(new Boolean(true)); // ↪ true
 *
 * isBoxedPrimitive(new Number(0)); // ↪ true
 *
 * isBoxedPrimitive(0); // ↪ false
 * ```
 */
export function isBoxedPrimitive(value: unknown): value is BoxedPrimitive {
  return (
    isBooleanObject(value) ||
    isStringObject(value) ||
    isNumberObject(value) ||
    isSymbolObject(value) ||
    isBigIntObject(value)
  );
}
(isBoxedPrimitive as Guard).expectation = 'be a boxed primitive';
