// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hostModule } from '@openinf/util-core';

const hostInspect = _hostModule<{
  inspect(value: unknown, options?: { getters?: boolean }): string;
}>('node:util')?.['inspect'];

/**
 * Describes a value briefly. Every use of `assert` brings this along, so where
 * the host has no `util.inspect` it makes do with what the language has, rather
 * than with the much larger description `assertValue` gives.
 * @param value The value to describe.
 * @returns The description.
 */
function describe(value: unknown): string {
  try {
    if (hostInspect !== undefined) return hostInspect(value, { getters: true });
    return (
      (typeof value === 'object' || typeof value === 'string'
        ? JSON.stringify(value)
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
