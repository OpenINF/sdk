// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

const { getPrototypeOf } = Object;
const { apply } = Reflect;

/**
 * What one of the Temporal types holds: its ISO string, and for those that are
 * a moment in time, which moment. The string rounds an offset to the minute, so
 * two moments seconds apart can share one.
 */
export type TemporalContents = readonly [
  tag: string,
  iso: string,
  epochNanoseconds: bigint | undefined,
];

/**
 * Reads what a Temporal object holds. It asks the prototype of the value, not
 * the host, so that the objects of a polyfill can be read as well.
 * @private
 * @param value The object.
 * @returns What it holds, or `undefined` if it is no Temporal object. One only
 * made to inherit from a Temporal type is none, as its methods refuse it.
 */
export function _temporalContents(value: object): TemporalContents | undefined {
  try {
    const prototype = getPrototypeOf(value) as object;
    const tag: unknown = Reflect.get(prototype, Symbol.toStringTag);
    if (typeof tag !== 'string' || !/^Temporal\.\w+$/.test(tag)) {
      return undefined;
    }
    // oxlint-disable-next-line typescript/unbound-method -- applied to the value.
    const { toString } = prototype;
    return [
      tag,
      apply(toString, value, []),
      Reflect.get(prototype, 'epochNanoseconds', value) as bigint | undefined,
    ];
  } catch {
    return undefined;
  }
}
