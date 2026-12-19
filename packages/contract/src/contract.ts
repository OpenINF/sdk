// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Validator } from '@openinf/util-core';
import { InvalidPropertyValueError } from '@openinf/util-errors';
import { curlyQuote } from '@openinf/util-text';

import type { StandardSchemaV1 } from './standard-schema';

const { apply, getOwnPropertyDescriptor } = Reflect;

/**
 * One rule of a contract: the property it governs and the guard or validator
 * its value must satisfy.
 * @category Testing and Comparison Operations
 */
export interface ContractRule {
  /**
   * The property's path from the checked object, its segments joined by `.`.
   */
  readonly path: string;
  /**
   * The guard or validator the property's value must satisfy. Its
   * `expectation` is the rule's wording.
   */
  readonly validator: Validator;
}

/**
 * A property that broke its rule.
 * @category Testing and Comparison Operations
 */
export interface ContractViolation {
  /**
   * The property's path, as in {@link ContractRule.path}.
   */
  readonly path: string;
  /**
   * What the rule expects, worded to follow "must", as in "be a safe integer".
   */
  readonly expected: string;
  /**
   * The value that was found, or `undefined` when there was none to read.
   */
  readonly received: unknown;
  /**
   * The rule as a sentence: `<path> must <expected>`.
   */
  readonly message: string;
}

/**
 * The outcome of {@link Contract.check}.
 * @category Testing and Comparison Operations
 */
export type ContractResult =
  | { readonly ok: true; readonly violations: readonly [] }
  | { readonly ok: false; readonly violations: readonly ContractViolation[] };

/**
 * A named set of rules over an object's properties. The same object states
 * the rules in words, checks values against them, and reports what broke in
 * words a person or an agent can act on.
 * @category Testing and Comparison Operations
 */
export interface Contract extends StandardSchemaV1<unknown, unknown> {
  /**
   * The name of the object the contract governs, as in `refund`.
   */
  readonly name: string;
  /**
   * The rules, in the order they were given.
   */
  readonly rules: readonly ContractRule[];
  /**
   * The rules as sentences, one per rule, in the order they were given.
   * @returns Sentences such as "refund.amount must be a safe integer".
   */
  describe(): string[];
  /**
   * Checks every rule against `value` and reports each one that broke.
   * Getters on `value` are never run: a property is read only when it is an
   * own data property.
   * @param value The value to check.
   * @returns The outcome, with every violation found.
   */
  check(value: unknown): ContractResult;
  /**
   * Throws for the first rule `value` breaks.
   * @param value The value to check.
   * @throws {InvalidPropertyValueError} `ERR_INVALID_PROPERTY_VALUE`, naming
   * the property and the rule it broke.
   */
  assert(value: unknown): void;
}

// The wording comes from the validator, which may be someone else's code: if
// reading or building it throws, the rule still broke and is still reported.
function expectationOf(validator: Validator): string {
  try {
    const { expectation } = validator;
    const words =
      typeof expectation === 'function' ? expectation() : expectation;
    return typeof words === 'string' && words.length > 0 ? words : 'be valid';
  } catch {
    return 'be valid';
  }
}

// `InvalidPropertyValueError` describes the value it is given, and for an
// object or a function that means inspecting it, which can run its getters.
// Those are described by type alone, so asserting never reads a property of
// the value it rejects.
function violationError(
  name: string,
  path: string,
  received: unknown,
  expected: string
): InvalidPropertyValueError {
  const reason = `must ${expected}`;
  if (
    received === null ||
    (typeof received !== 'object' && typeof received !== 'function')
  ) {
    return new InvalidPropertyValueError(name, path, received, reason);
  }

  const error = new InvalidPropertyValueError(name, path, undefined, reason);
  const placeholder = `. Received ${curlyQuote('undefined')}`;
  const original = error.message;
  if (original.endsWith(placeholder)) {
    error.message = `${original.slice(0, -placeholder.length)}. Received type ${curlyQuote(typeof received)}`;
    if (typeof error.stack === 'string') {
      error.stack = error.stack.replace(original, error.message);
    }
  }
  return error;
}

type Read =
  | { readonly kind: 'value'; readonly value: unknown }
  | { readonly kind: 'missing' }
  | { readonly kind: 'accessor' }
  | { readonly kind: 'unreadable' };

// A value from an agent is treated as hostile, as the SDK's guards treat
// theirs: only own data properties are read, so a getter never runs, and a
// proxy whose trap throws counts as unreadable instead of escaping.
function readPath(root: unknown, segments: readonly string[]): Read {
  let current = root;

  for (const segment of segments) {
    if (
      current === null ||
      (typeof current !== 'object' && typeof current !== 'function')
    ) {
      return { kind: 'missing' };
    }

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = apply(getOwnPropertyDescriptor, undefined, [
        current,
        segment,
      ]) as PropertyDescriptor | undefined;
    } catch {
      return { kind: 'unreadable' };
    }

    if (descriptor === undefined) return { kind: 'missing' };
    if (!('value' in descriptor)) return { kind: 'accessor' };
    current = descriptor.value;
  }

  return { kind: 'value', value: current };
}

function runValidator(validator: Validator, value: unknown): boolean {
  try {
    return validator(value) === true;
  } catch {
    return false;
  }
}

const ACCESSOR_EXPECTATION = 'be a data property, not a getter or setter';
const UNREADABLE_EXPECTATION = 'be readable';

/**
 * Creates a contract over the properties of an object named `name`.
 * @since 3.1.0
 * @category Testing and Comparison Operations
 * @param name The name of the object the contract governs, used in messages.
 * @param rules The validator for each property, keyed by its path, or as
 * `[path, validator]` entries to keep their order exactly. A path may reach
 * into nested objects with `.`, as in `customer.email`.
 * @returns The contract.
 * @example
 * ```ts
 * import { contract } from '@openinf/contract';
 * import { and } from '@openinf/util-core';
 * import { isPositive, isSafeInteger } from '@openinf/util-number';
 *
 * const refund = contract('refund', {
 *   amount: and(isSafeInteger, isPositive),
 * });
 *
 * refund.describe();
 * // ↪ ['refund.amount must be a safe integer and be a positive number']
 *
 * refund.check({ amount: 0 }).ok; // ↪ false
 * ```
 */
export function contract(
  name: string,
  rules:
    | Readonly<Record<string, Validator>>
    | readonly (readonly [path: string, validator: Validator])[]
): Contract {
  if (typeof name !== 'string' || name.length === 0) {
    throw new TypeError('A contract needs a non-empty name');
  }

  // An object lists integer-like keys first, whatever order they were written
  // in, so callers that care about order, such as `fromTable`, pass entries.
  const entries = Array.isArray(rules)
    ? (rules as readonly (readonly [string, Validator])[])
    : Object.entries(rules as Readonly<Record<string, Validator>>);
  const list: ContractRule[] = entries.map(([path, validator]) => {
    if (typeof validator !== 'function') {
      throw new TypeError(`The rule for '${path}' is not a function`);
    }
    return Object.freeze({ path, validator });
  });

  const sentence = (path: string, expected: string): string =>
    `${name}.${path} must ${expected}`;

  const check = (value: unknown): ContractResult => {
    const violations: ContractViolation[] = [];

    for (const { path, validator } of list) {
      const read = readPath(value, path.split('.'));
      let expected: string | undefined;
      let received: unknown;

      if (read.kind === 'accessor') {
        expected = ACCESSOR_EXPECTATION;
      } else if (read.kind === 'unreadable') {
        expected = UNREADABLE_EXPECTATION;
      } else {
        received = read.kind === 'value' ? read.value : undefined;
        if (!runValidator(validator, received)) {
          expected = expectationOf(validator);
        }
      }

      if (expected !== undefined) {
        violations.push(
          Object.freeze({
            path,
            expected,
            received,
            message: sentence(path, expected),
          })
        );
      }
    }

    return violations.length === 0
      ? { ok: true, violations: [] }
      : { ok: false, violations };
  };

  const self: Contract = {
    name,
    rules: Object.freeze(list),
    describe: () =>
      list.map(({ path, validator }) =>
        sentence(path, expectationOf(validator))
      ),
    check,
    assert(value: unknown): void {
      const result = check(value);
      if (!result.ok) {
        const [first] = result.violations;
        // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
        const { path, expected, received } = first!;
        throw violationError(name, path, received, expected);
      }
    },
    '~standard': {
      version: 1,
      vendor: 'openinf',
      validate(value: unknown) {
        const result = check(value);
        return result.ok
          ? { value }
          : {
              issues: result.violations.map(({ path, message }) => ({
                message,
                path: path.split('.'),
              })),
            };
      },
    },
  };

  return Object.freeze(self);
}
