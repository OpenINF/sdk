// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Generated input rather than chosen examples. A failure prints the smallest
// input that causes it, and the seed to repeat it with.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runInNewContext } from 'node:vm';

import fc from 'fast-check';

import { _stringifyValue } from '../src/_internal/_stringify-value';
import { isDeepEqual } from '../src/index';

type Make = (part: unknown) => unknown;
type Constructor = new (...args: unknown[]) => object;

// Read by name, because the oldest supported Node.js lacks some of them.
const globals = globalThis as unknown as Record<string, Constructor>;
const temporal = (
  globalThis as unknown as { Temporal?: Record<string, Constructor> }
).Temporal;

/** More elements than `util.inspect` shows unless told to. */
const many = Array.from({ length: 150 }, (_, index) => index);

/** Built-ins that can hold any value, by a name that starts with the class. */
const holders: Record<string, Make> = {
  Object: (part) => ({ key: part }),
  'Object without a prototype': (part) =>
    Object.assign(Object.create(null) as object, { key: part }),
  'Object with a symbol key': (part) => ({ [Symbol.for('key')]: part }),
  Array: (part) => [part],
  'Array of many': (part) => [...many, part],
  Map: (part) => new Map([['key', part]]),
  'Map key': (part) => new Map([[part, 'value']]),
  'Map of many': (part) =>
    new Map<unknown, unknown>([...many.entries(), ['key', part]]),
  Set: (part) => new Set([part]),
  // Apart from the part, because a set holds a number once.
  'Set of many': (part) => new Set([...many.map(String), [part]]),
  Error: (part) => new Error('message', { cause: part }),
  AggregateError: (part) => new AggregateError([part], 'message'),
  SuppressedError: (part) => new globals['SuppressedError']!(part, 0),
  'SuppressedError suppressed': (part) =>
    new globals['SuppressedError']!(0, part),
};

const bytes = (part: unknown) => new Uint8Array([...many, Number(part)]);
const fromBytes = (name: string) => (part: unknown) => {
  const contents = bytes(part);
  const buffer = new globals[name]!(contents.length) as ArrayBuffer;
  new Uint8Array(buffer).set(contents);
  return buffer;
};
const fromElement = (name: string) => (part: unknown) =>
  new globals[name]!([name.startsWith('Big') ? BigInt(Number(part)) : part]);
const fromMessage = (name: string) => (part: unknown) =>
  new globals[name]!(String(part));

/** Built-ins that hold something of their own, made here from a small number. */
const leaves: Record<string, Make> = {
  number: (part) => part,
  string: String,
  bigint: (part) => BigInt(Number(part)),
  Number: (part) => Object(part) as unknown,
  String: (part) => Object(String(part)) as unknown,
  BigInt: (part) => Object(BigInt(Number(part))) as unknown,
  Boolean: (part) => Object(Number(part) % 2 === 0) as unknown,
  Symbol: (part) => Object(Symbol.for(String(part))) as unknown,
  Date: (part) => new Date(Number(part)),
  RegExp: (part) => new RegExp(String(part)),
  ArrayBuffer: fromBytes('ArrayBuffer'),
  SharedArrayBuffer: fromBytes('SharedArrayBuffer'),
  DataView: (part) => new DataView(bytes(part).buffer),
  ...Object.fromEntries(
    [
      'BigInt64Array',
      'BigUint64Array',
      'Float16Array',
      'Float32Array',
      'Float64Array',
      'Int16Array',
      'Int32Array',
      'Int8Array',
      'Uint16Array',
      'Uint32Array',
      'Uint8Array',
      'Uint8ClampedArray',
    ].map((name) => [name, fromElement(name)])
  ),
  ...Object.fromEntries(
    [
      'EvalError',
      'RangeError',
      'ReferenceError',
      'SyntaxError',
      'TypeError',
      'URIError',
    ].map((name) => [name, fromMessage(name)])
  ),
  'Temporal.Duration': (part) => new temporal!['Duration']!(part),
  'Temporal.Instant': (part) => new temporal!['Instant']!(BigInt(Number(part))),
  'Temporal.PlainDate': (part) => new temporal!['PlainDate']!(part, 1, 1),
  'Temporal.PlainDateTime': (part) =>
    new temporal!['PlainDateTime']!(part, 1, 1),
  'Temporal.PlainMonthDay': (part) =>
    new temporal!['PlainMonthDay']!(1, Number(part) + 1),
  'Temporal.PlainTime': (part) => new temporal!['PlainTime']!(part),
  'Temporal.PlainYearMonth': (part) =>
    new temporal!['PlainYearMonth']!(part, 1),
  'Temporal.ZonedDateTime': (part) =>
    new temporal!['ZonedDateTime']!(BigInt(Number(part)), 'UTC'),
};

/** Built-ins whose contents cannot be read, so each equals only itself. */
const unreadable: Record<string, () => unknown> = {
  AsyncDisposableStack: () => new globals['AsyncDisposableStack']!(),
  DisposableStack: () => new globals['DisposableStack']!(),
  FinalizationRegistry: () => new FinalizationRegistry(() => {}),
  Function: () => () => {},
  Iterator: () => [1].values(),
  Promise: () => Promise.resolve(1),
  WeakMap: () => new WeakMap(),
  WeakRef: () => new WeakRef({}),
  WeakSet: () => new WeakSet(),
  'Intl.Collator': () => new Intl.Collator('en'),
  'Intl.DateTimeFormat': () => new Intl.DateTimeFormat('en'),
  'Intl.DisplayNames': () => new Intl.DisplayNames('en', { type: 'region' }),
  'Intl.DurationFormat': () =>
    new (Intl as unknown as Record<string, Constructor>)['DurationFormat']!(
      'en'
    ),
  'Intl.ListFormat': () => new Intl.ListFormat('en'),
  'Intl.Locale': () => new Intl.Locale('en'),
  'Intl.NumberFormat': () => new Intl.NumberFormat('en'),
  'Intl.PluralRules': () => new Intl.PluralRules('en'),
  'Intl.RelativeTimeFormat': () => new Intl.RelativeTimeFormat('en'),
  'Intl.Segmenter': () => new Intl.Segmenter('en'),
};

/**
 * The names of every class the language has here. An empty context holds the
 * language's own globals and nothing that Node.js adds, apart from `console`
 * and `WebAssembly`.
 */
const builtIns = runInNewContext(`
  const classesOf = (holder, prefix) =>
    Object.getOwnPropertyNames(holder)
      .filter((name) => typeof holder[name] === 'function')
      .filter((name) => holder[name].prototype !== undefined)
      .map((name) => prefix + name);
  [
    ...classesOf(globalThis, ''),
    ...classesOf(Intl, 'Intl.'),
    ...(typeof Temporal === 'object' ? classesOf(Temporal, 'Temporal.') : []),
  ].join();
`).split(',') as string[];

/** Whether this Node.js has what a row of the tables above is named after. */
function isHere(row: string): boolean {
  const name = row.split(' ', 1)[0]!;
  return /^[a-z]/.test(name) || builtIns.includes(name);
}

/** A value to make: a built-in by name, and what goes in it. */
type Recipe = [holder: string, content: Recipe] | [leaf: string, part: number];

/** The number that no recipe starts out with. */
const CHANGED = 9;

/**
 * Makes a value.
 * @param recipe What to make.
 * @param change Whether to put something else in the innermost built-in.
 * @returns A new value every time.
 */
function make([name, content]: Recipe, change = false): unknown {
  return typeof content === 'number'
    ? leaves[name]!(change ? CHANGED : content)
    : holders[name]!(make(content, change));
}

const part = fc.constantFrom(0, 2, 4);
const leaf = fc.tuple(
  fc.constantFrom(...Object.keys(leaves).filter(isHere)),
  part
);
const { recipe } = fc.letrec<{ recipe: Recipe }>((tie) => ({
  recipe: fc.oneof(
    { maxDepth: 3, withCrossShrink: true },
    leaf,
    fc.tuple(
      fc.constantFrom(...Object.keys(holders).filter(isHere)),
      tie('recipe')
    )
  ),
}));

describe('generated built-in objects', () => {
  it('should include every class the language has', () => {
    const rows = [holders, leaves, unreadable].flatMap(Object.keys);
    const covered = new Set(rows.map((row) => row.split(' ', 1)[0]));

    // A name listed here needs a row in one of the tables above, and
    // `isDeepEqual` and assertion messages have to know what it holds.
    assert.deepStrictEqual(
      builtIns.filter((name) => !covered.has(name)),
      []
    );
  });

  it('should be equal when made alike, and not once changed', () => {
    fc.assert(
      fc.property(recipe, (made) => {
        assert.strictEqual(isDeepEqual(make(made), make(made)), true);
        assert.strictEqual(isDeepEqual(make(made), make(made, true)), false);
      }),
      { numRuns: 2000 }
    );
  });

  it('should be told apart from each other', () => {
    fc.assert(
      fc.property(leaf, leaf, (one, other) => {
        fc.pre(one[0] !== other[0]);
        assert.strictEqual(isDeepEqual(make(one), make(other)), false);
        assert.notStrictEqual(
          _stringifyValue(make(one)),
          _stringifyValue(make(other))
        );
      }),
      { numRuns: 2000 }
    );
  });

  it('should equal only themselves when they cannot be read', () => {
    for (const row of Object.keys(unreadable).filter(isHere)) {
      const value = unreadable[row]!();
      assert.strictEqual(isDeepEqual(value, value), true, row);
      assert.strictEqual(isDeepEqual(value, unreadable[row]!()), false, row);
    }
  });

  it('should be described apart in a message when they differ', () => {
    // An error is shown by its message alone, which here is always the same.
    const shownInFull = recipe.filter(([name]) => !/^\w*Error\b/.test(name));

    fc.assert(
      fc.property(shownInFull, (made) => {
        assert.notStrictEqual(
          _stringifyValue(make(made)),
          _stringifyValue(make(made, true))
        );
      }),
      { numRuns: 2000 }
    );
  });
});
