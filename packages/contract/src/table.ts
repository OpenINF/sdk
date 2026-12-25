// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import {
  isArray,
  isBoolean,
  isNumber,
  isString,
  isUndefined,
  or,
} from '@openinf/util-core';
import type { Guard, Validator } from '@openinf/util-core';
import { mdTbl2json } from '@openinf/util-md-table';
import {
  isFiniteNumber,
  isInteger,
  isNegative,
  isPositive,
  isPositiveInteger,
  isSafeInteger,
} from '@openinf/util-number';
import { isEmail, isNonEmptyString } from '@openinf/util-string';

import { contract } from './contract';
import type { Contract } from './contract';
import { unwrapCode } from './markdown';

// Tool results are often lists, and an empty one is how a failed search or a
// read of the wrong file usually looks. `isArray` sees through realms. A real
// array's `length` is a data property; only a Proxy around an array could run
// code on reading it, and a check that throws counts as broken.
const isNonEmptyArray = ((value: unknown): value is unknown[] =>
  isArray(value) && value.length > 0) as Guard<unknown[]>;
isNonEmptyArray.expectation = 'be a non-empty array';

/**
 * Words a contract table may use in its rule column, each mapped to the guard
 * or validator it stands for.
 * @category Testing and Comparison Operations
 */
export type RuleVocabulary = Readonly<Record<string, Validator>>;

/**
 * The words {@link fromTable} understands by default. Besides these, a rule
 * may say `at most <number>`, `at least <number>`, `one of: <a>, <b>, ...`
 * (which takes the rest of the cell), and `optional`, which also accepts a
 * missing value.
 * @category Testing and Comparison Operations
 */
export const defaultRuleVocabulary: RuleVocabulary = Object.freeze({
  array: isArray,
  boolean: isBoolean,
  'email address': isEmail,
  'finite number': isFiniteNumber,
  integer: isInteger,
  negative: isNegative,
  'non-empty array': isNonEmptyArray,
  'non-empty string': isNonEmptyString,
  number: isNumber,
  positive: isPositive,
  'positive integer': isPositiveInteger,
  'safe integer': isSafeInteger,
  string: isString,
});

function oneOf(choices: readonly string[]): Guard<string> {
  const allowed = new Set(choices);
  const guard = ((value: unknown): value is string =>
    typeof value === 'string' && allowed.has(value)) as Guard<string>;
  guard.expectation = `be one of ${choices.map((c) => `'${c}'`).join(', ')}`;
  return guard;
}

function bound(kind: 'at most' | 'at least', limit: number): Guard<number> {
  const guard = ((value: unknown): value is number =>
    typeof value === 'number' &&
    (kind === 'at most' ? value <= limit : value >= limit)) as Guard<number>;
  guard.expectation = `be ${kind} ${limit}`;
  return guard;
}

function wordsOf(validator: Validator): string {
  try {
    const { expectation } = validator;
    const words =
      typeof expectation === 'function' ? expectation() : expectation;
    return typeof words === 'string' && words.length > 0 ? words : 'be valid';
  } catch {
    return 'be valid';
  }
}

// `and` from util-core, for any number of rules: its overloads stop at four.
function allOf(validators: readonly Validator[]): Validator {
  const validator: Validator = (value: unknown): boolean =>
    validators.every((v) => v(value));
  validator.expectation = () => validators.map(wordsOf).join(' and ');
  return validator;
}

function optional(required: Validator): Validator {
  const validator: Validator = or(isUndefined, required as Guard);
  validator.expectation = () => `be missing or ${wordsOf(required)}`;
  return validator;
}

const DECIMAL = /^-?\d+(?:\.\d+)?$/;

function numberIn(phrase: string, prefix: string): number {
  const text = phrase.slice(prefix.length).trim();
  if (!DECIMAL.test(text)) {
    throw new SyntaxError(`'${phrase}' needs a number after '${prefix}'`);
  }
  const limit = Number(text);
  if (!Number.isFinite(limit)) {
    throw new SyntaxError(`'${phrase}' needs a finite number`);
  }
  return limit;
}

const SEPARATOR_CELL = /^:?-+:?$/;

// The parser takes the second line as the separator whatever it holds, so a
// table without one would lose its first rule without a word.
function assertSeparator(markdown: string): void {
  const lines = markdown
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const cells =
    lines.length < 2
      ? []
      : String(lines[1])
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());
  if (cells.length === 0 || !cells.every((cell) => SEPARATOR_CELL.test(cell))) {
    throw new SyntaxError(
      'The table needs a separator line, such as | --- | --- |, under its headings'
    );
  }
}

function unescapePipes(cell: string): string {
  return cell.replaceAll('\\|', '|');
}

function normalize(words: string): string {
  return words.trim().toLowerCase();
}

// Rules are matched case-insensitively, so the vocabulary's own words are too,
// and two words that only differ in case would make a rule ambiguous.
function normalizeVocabulary(
  vocabulary: RuleVocabulary
): ReadonlyMap<string, Validator> {
  const words = new Map<string, Validator>();
  for (const [word, validator] of Object.entries(vocabulary)) {
    const key = normalize(word);
    // Words the grammar reads before the vocabulary, or splits apart, could
    // never be reached, so a vocabulary that has them is refused.
    if (
      key === '' ||
      key.includes(',') ||
      key === 'optional' ||
      key.startsWith('one of:') ||
      key.startsWith('at most ') ||
      key.startsWith('at least ')
    ) {
      throw new SyntaxError(
        `The vocabulary word '${word}' can't be used in a rule`
      );
    }
    if (words.has(key)) {
      throw new SyntaxError(`The vocabulary has '${key}' more than once`);
    }
    words.set(key, validator);
  }
  return words;
}

function compileRule(
  cell: string,
  vocabulary: ReadonlyMap<string, Validator>
): Validator {
  const phrases = cell.split(',').map((phrase) => phrase.trim());
  const validators: Validator[] = [];
  let isOptional = false;

  for (let i = 0; i < phrases.length; i++) {
    // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
    const phrase = phrases[i]!;
    const lower = phrase.toLowerCase();

    if (lower === '') continue;
    if (lower === 'optional') {
      isOptional = true;
    } else if (lower.startsWith('one of:')) {
      const rest = [phrase.slice('one of:'.length), ...phrases.slice(i + 1)]
        .map((choice) => choice.trim())
        .filter((choice) => choice.length > 0);
      if (rest.length === 0) {
        throw new SyntaxError(`'${cell}' lists no choices after 'one of:'`);
      }
      validators.push(oneOf(rest));
      break;
    } else if (lower.startsWith('at most ')) {
      validators.push(bound('at most', numberIn(lower, 'at most ')));
    } else if (lower.startsWith('at least ')) {
      validators.push(bound('at least', numberIn(lower, 'at least ')));
    } else if (vocabulary.has(lower)) {
      validators.push(vocabulary.get(lower)!);
    } else {
      const known = [...vocabulary.keys()].sort().join(', ');
      throw new SyntaxError(
        `Unknown rule '${phrase}'. Known rules: ${known}, at most <n>, ` +
          `at least <n>, one of: <a>, <b>, optional`
      );
    }
  }

  if (validators.length === 0) {
    throw new SyntaxError(`'${cell}' states no rule`);
  }

  const required =
    validators.length === 1
      ? // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
        validators[0]!
      : allOf(validators);
  return isOptional ? optional(required) : required;
}

/**
 * Compiles a contract from a Markdown table with a `Value` column naming each
 * property and a `Rule` column stating, in comma-separated words, what its
 * value must be. Values may be wrapped in backticks and may start with the
 * contract's name, as in `` `refund.amount` ``.
 *
 * An unknown word in a rule is an error, never ignored: a contract that
 * quietly dropped a rule would promise more than it checks.
 * @since 3.1.0
 * @category Testing and Comparison Operations
 * @param name The name of the object the contract governs.
 * @param markdown The table.
 * @param vocabulary The words the rule column may use. Defaults to
 * {@link defaultRuleVocabulary}.
 * @returns The contract.
 * @throws {SyntaxError} If the table lacks a `Value` or `Rule` column, or a
 * rule uses a word the vocabulary doesn't have.
 * @example
 * ```ts
 * import { fromTable } from '@openinf/contract';
 *
 * const refund = fromTable(
 *   'refund',
 *   [
 *     '| Value | Rule |',
 *     '| --- | --- |',
 *     '| `refund.amount` | safe integer, positive, at most 5000 |',
 *     '| `refund.reason` | one of: duplicate, fraud, requested |',
 *   ].join('\n')
 * );
 *
 * refund.check({ amount: 120, reason: 'fraud' }).ok; // ↪ true
 * ```
 */
export function fromTable(
  name: string,
  markdown: string,
  vocabulary: RuleVocabulary = defaultRuleVocabulary
): Contract {
  assertSeparator(markdown);
  const words = normalizeVocabulary(vocabulary);
  // A repeated column would be silently overwritten by the parser, hiding a
  // rule, so the headers are checked as they are read.
  const headers = new Set<string>();
  // In Markdown, \| is a pipe inside a cell. The parser keeps the backslash
  // when it splits the row, so it is taken off here, and only before a pipe.
  const rows = mdTbl2json(markdown, unescapePipes, (header) => {
    const key = normalize(header);
    if (headers.has(key)) {
      throw new SyntaxError(
        `The table has a '${header}' column more than once`
      );
    }
    headers.add(key);
    return key;
  });
  const rules: [string, Validator][] = [];
  const seen = new Set<string>();

  if (rows.length === 0) {
    throw new SyntaxError('The table has no rows');
  }

  for (const row of rows) {
    if (!Object.hasOwn(row, 'value') || !Object.hasOwn(row, 'rule')) {
      throw new SyntaxError("The table needs a 'Value' and a 'Rule' column");
    }
    const value = String(row['value']);
    const rule = String(row['rule']);

    let path = unwrapCode(value);
    if (path.startsWith(`${name}.`)) {
      path = path.slice(name.length + 1);
    } else if (path.toLowerCase().startsWith(`${name.toLowerCase()}.`)) {
      // `Refund.note` for `refund` would read `args.Refund.note`, which is
      // always missing, so an `optional` rule on it would never check anything.
      throw new SyntaxError(
        `'${value}' starts with '${path.slice(0, name.length)}.', not '${name}.'`
      );
    }
    if (path.length === 0) {
      throw new SyntaxError(`A row names no value: '${value}'`);
    }
    if (seen.has(path)) {
      throw new SyntaxError(`'${path}' has more than one row`);
    }
    seen.add(path);

    rules.push([path, compileRule(rule, words)]);
  }

  return contract(name, rules);
}
