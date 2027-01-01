/**
 * @file Calls every published guard with every kind of value.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/guards-answer.test
 */

// A guard is asked about values nobody has checked yet, so whatever it is given
// it has to answer with a boolean. One that throws takes down the caller that
// used it to be safe. A guard belongs to nobody's list here: it is found by the
// `expectation` it carries, so a new one is covered as soon as it is exported.
import { deepStrictEqual, ok } from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

type Guard = ((value: unknown) => unknown) & { expectation: unknown };
type Exports = Record<string, unknown>;

const require = createRequire(import.meta.url);
const packages = new URL('../packages/', import.meta.url);

/**
 * Makes one value of every kind, new each time, because an exported function
 * may change what it is given.
 *
 * Left out are values that throw by themselves, such as a revoked proxy: some
 * guards have to read a property to answer at all.
 */
function makeValues(): Record<string, unknown> {
  const circular: Record<string, unknown> = {};
  circular['self'] = circular;

  return {
    undefined: undefined,
    null: null,
    true: true,
    zero: 0,
    'negative zero': -0,
    NaN: NaN,
    Infinity: Infinity,
    bigint: 1n,
    string: 'a',
    'empty string': '',
    'numeric string': '1',
    symbol: Symbol('a'),
    function: () => 1,
    class: class A {},
    object: { a: 1 },
    'object without a prototype': Object.create(null) as unknown,
    'circular object': circular,
    'object of another realm': runInNewContext('({ a: [1] })') as unknown,
    array: [1, 'a'],
    'empty array': [],
    // oxlint-disable-next-line no-sparse-arrays -- a hole is the point.
    'array with a hole': [1, , 2],
    'array of another realm': runInNewContext('[1]') as unknown,
    Date: new Date(0),
    'invalid Date': new Date(NaN),
    RegExp: /a/g,
    Map: new Map([[1, 2]]),
    Set: new Set([1]),
    WeakMap: new WeakMap(),
    Error: new Error('a'),
    Promise: Promise.resolve(1),
    Buffer: Buffer.from('a'),
    Uint8Array: new Uint8Array(1),
    ArrayBuffer: new ArrayBuffer(1),
    DataView: new DataView(new ArrayBuffer(1)),
    URL: new URL('https://example.com'),
    'boxed number': Object(1) as unknown,
    'boxed symbol': Object(Symbol('a')) as unknown,
    // Not every Node.js version that this repository works with has it.
    ...('Temporal' in globalThis && {
      'Temporal.Instant': Temporal.Instant.fromEpochMilliseconds(0),
      'Temporal.PlainDate': new Temporal.PlainDate(2000, 1, 1),
      'Temporal.PlainMonthDay': new Temporal.PlainMonthDay(1, 1),
    }),
  };
}

const { isNumber, isString } = require(
  fileURLToPath(new URL('util-core', packages))
) as { isNumber: Guard; isString: Guard };

/**
 * What to call a function with that makes a guard, where not every value will
 * do. Each entry is one list of arguments.
 */
const argumentsFor: Record<string, unknown[][]> = {
  and: [[isString, isNumber]],
  fromText: [[isNumber]],
  fromJsonSchema: [
    [true],
    [{ type: ['object', 'null'], required: ['a'] }],
    [{ enum: [{ a: 1 }, [1, 'a']], uniqueItems: true, minProperties: 1 }],
  ],
  hasInterface: [['A', { a: isString }]],
  hasProperties: [[{ a: isString }]],
  isArrayOf: [[isString]],
  isIntegerInRange: [[0, 1]],
  isMatch: [[/a/]],
  isNumberInRange: [[0, 1]],
  isOneOf: [['a', 1, null]],
  isRecordOf: [[isString]],
  isStringContaining: [['a']],
  isStringNotContaining: [['a']],
  isStringOfLength: [[1, 2]],
  isTupleOf: [[isString, isNumber]],
  not: [[isString]],
  optional: [[isString]],
  or: [[isString, isNumber]],
  withConversion: [[isString, String]],
  withDefault: [[isString, 'a']],
  withDescription: [[isString, 'A name']],
};

function isGuard(value: unknown): value is Guard {
  return typeof value === 'function' && 'expectation' in value;
}

/** The guards that an exported function makes, each with a name for it. */
function guardsMadeBy(name: string, exported: unknown): [string, Guard][] {
  if (typeof exported !== 'function') return [];

  const make = exported as (...args: unknown[]) => unknown;
  const listed = argumentsFor[name];
  if (listed !== undefined) {
    return listed.map((list) => {
      const made = make(...list);
      ok(isGuard(made), `${name} makes no guard from its arguments here`);
      return [name, made];
    });
  }

  return Object.entries(makeValues()).flatMap(([label, value]) => {
    let made: unknown;
    try {
      made = make(value);
    } catch {
      // It takes something else, or is a class.
      return [];
    }
    return isGuard(made) ? [[`${name}(${label})`, made]] : [];
  });
}

/** What is wrong with how a guard answers, or with what it says it expects. */
function faultsOf(name: string, guard: Guard): string[] {
  const faults: string[] = [];

  for (const [label, value] of Object.entries(makeValues())) {
    try {
      const answer = guard(value);
      if (typeof answer !== 'boolean') {
        faults.push(`${name} answers ${typeof answer} for ${label}`);
      }
    } catch (error) {
      faults.push(`${name} throws for ${label}: ${String(error)}`);
    }
  }

  try {
    const { expectation } = guard;
    const words: unknown =
      typeof expectation === 'function' ? expectation() : expectation;
    if (typeof words !== 'string' || words.trim() === '') {
      faults.push(`${name} does not say what it expects`);
    }
  } catch (error) {
    faults.push(`${name} throws when asked what it expects: ${String(error)}`);
  }

  return faults;
}

for (const directory of readdirSync(packages)) {
  test(`the guards of ${directory} answer for every value`, () => {
    const exports = require(
      fileURLToPath(new URL(directory, packages))
    ) as Exports;
    const guards = Object.entries(exports).flatMap(
      ([name, exported]): [string, Guard][] =>
        isGuard(exported) ? [[name, exported]] : guardsMadeBy(name, exported)
    );

    deepStrictEqual(
      guards.flatMap(([name, guard]) => faultsOf(name, guard)),
      []
    );
  });
}
