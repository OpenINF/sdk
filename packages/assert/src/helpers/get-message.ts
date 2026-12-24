// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hostModule } from '@openinf/util-core';

const hostInspect = _hostModule<{
  inspect(
    value: unknown,
    options?: { depth?: number; getters?: boolean }
  ): string;
}>('node:util')?.['inspect'];

/**
 * How deep the host's description goes. Each level can repeat what a graph
 * shares many times over, so this shows more than the usual two but not all.
 */
const DEPTH = 5;

/** How many values the fallback writes out before it gives up. */
const MAX_VALUES = 1000;

/**
 * Writes a value as JSON, unless it is too big to be of use in a message. A
 * graph that reaches one object along many paths would repeat it for each, which
 * can take far more time and memory than the graph itself.
 * @param value The value to write.
 * @returns The JSON, or `undefined` for a value that has none.
 */
function stringify(value: unknown): string | undefined {
  let count = 0;
  return JSON.stringify(value, (_key, child: unknown) => {
    count += 1;
    if (count > MAX_VALUES) throw new RangeError('Too many values');
    return child;
  });
}

/**
 * Describes a value briefly. Every use of `assert` brings this along, so where
 * the host has no `util.inspect` it makes do with what the language has, rather
 * than with the much larger description `assertValue` gives.
 * @param value The value to describe.
 * @returns The description.
 */
function describe(value: unknown): string {
  try {
    if (hostInspect !== undefined)
      return hostInspect(value, { depth: DEPTH, getters: true });
    return (
      (typeof value === 'object' || typeof value === 'string'
        ? stringify(value)
        : undefined) ?? String(value)
    );
  } catch {
    return typeof value;
  }
}

/**
 * The subset of {@link AssertionErrorConstructorOptions} needed to build a
 * default message.
 */
export interface MessageOptions {
  actual?: unknown;
  expected?: unknown;
  operator?: string;
}

/**
 * Builds a default `AssertionError` message from the actual/expected values
 * and the comparison operator that failed.
 * @param options The failed comparison to describe.
 * @returns The generated message.
 */
export function getMessage(options: MessageOptions): string {
  if (!options.operator) {
    return 'Assertion failed';
  }

  return `Expected ${describe(options.actual)} ${
    options.operator
  } ${describe(options.expected)}`;
}
