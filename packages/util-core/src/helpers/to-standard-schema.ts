// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _issuesOf } from '../_internal/_issues-of';
import type { Guard, Validator } from '../types';

/**
 * One thing that is wrong with a value.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 */
export interface StandardIssue {
  /** What was expected. */
  readonly message: string;
  /** The keys that lead to what is wrong, from the outside in. */
  readonly path: readonly PropertyKey[];
}

/**
 * A schema as the [Standard Schema](https://standardschema.dev) interface
 * describes it, which form, router and API libraries accept. It always answers at
 * once, never with a promise.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @template T The type of the values it accepts.
 */
export interface StandardSchema<T> {
  /** What the interface asks for, under the name it gives. */
  readonly '~standard': {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (
      value: unknown
    ) =>
      | { readonly value: T; readonly issues?: undefined }
      | { readonly issues: readonly StandardIssue[] };
    /** Holds the type for the compiler. There is no such property. */
    readonly types?: { readonly input: T; readonly output: T } | undefined;
  };
}

/**
 * Makes a schema from a guard, for a library that takes any
 * [Standard Schema](https://standardschema.dev): a form, a router, an API
 * framework.
 *
 * A value that fails is reported with what the guard expects. One made with
 * {@link hasInterface}, {@link isArrayOf}, {@link isRecordOf},
 * {@link isTupleOf}, {@link and} or {@link optional} is reported part by part,
 * with the path to each. The message does not repeat the value, which may be
 * private.
 * @since 3.0.0
 * @category Testing and Comparison Operations
 * @param guard The guard.
 * @returns The schema.
 * @example
 * ```ts
 * import {
 *   hasInterface,
 *   isNumber,
 *   isString,
 *   toStandardSchema,
 * } from '@openinf/util-core';
 *
 * const isUser = hasInterface<{ name: string; age: number }>('User', {
 *   name: isString,
 *   age: isNumber,
 * });
 *
 * const result = toStandardSchema(isUser)['~standard'].validate({
 *   name: 'Ada',
 *   age: '36',
 * });
 *
 * result.issues; // ↪ [{ message: 'Expected value to be a number', path: ['age'] }]
 * ```
 */
export function toStandardSchema<T>(guard: Guard<T>): StandardSchema<T>;
export function toStandardSchema(guard: Validator): StandardSchema<unknown>;
export function toStandardSchema(guard: Validator): StandardSchema<unknown> {
  return {
    '~standard': {
      version: 1,
      vendor: 'openinf',
      validate: (value) =>
        guard(value) ? { value } : { issues: [..._issuesOf(guard, value)] },
    },
  };
}
