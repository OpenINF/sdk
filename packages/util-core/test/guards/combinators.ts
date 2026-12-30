// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  and,
  hasInterface,
  isArrayOf,
  isNumber,
  isOneOf,
  isRecordOf,
  isString,
  isTupleOf,
  isUndefined,
  not,
  optional,
  or,
  type Guard,
  type OptionalGuard,
  type Primitive,
  type Tagged,
  type Validator,
} from '../../src';

const unnamed: Validator = () => false;

function expectationOf(guard: Validator): string | undefined {
  return typeof guard.expectation === 'function'
    ? guard.expectation()
    : guard.expectation;
}

describe('and, or', () => {
  it('should take checks that do not narrow, and then not narrow', () => {
    const isShort: Validator = (value) => String(value).length < 3;
    isShort.expectation = 'be short';
    const value: string | number = 'abcd' as string | number;
    if (!and(isString, isShort)(value)) {
      // Still both types: a long string fails too.
      const rest: string | number = value;
      assert.strictEqual(rest, 'abcd');
    }
    assert.strictEqual(or(isNumber, isShort)('ab'), true);
    assert.strictEqual(or(isNumber, isShort)('abc'), false);
    assert.strictEqual(
      expectationOf(and(isString, isShort)),
      'be a string and be short'
    );
  });
});

describe(not.name, () => {
  it('should turn a guard around, keeping what is left of the type', () => {
    const mixed: (string | number)[] = ['a', 1, 'b', 2];
    const numbers: number[] = mixed.filter(not(isString));
    assert.deepStrictEqual(numbers, [1, 2]);
    assert.strictEqual(not(unnamed)(1), true);
  });

  it('should keep a type that fits only partly on both sides', () => {
    const isNotA = not(isOneOf('a'));
    const text = 'a' as string | number;
    if (!isNotA(text)) {
      const rest: string = text;
      assert.strictEqual(rest, 'a');
    }
    const passed: (string | number)[] = [text, 'b', 1].filter(isNotA);
    assert.deepStrictEqual(passed, ['b', 1]);
    const anything: unknown = 'a';
    if (!not(isString)(anything)) {
      // Not `never`, which would let this through.
      // @ts-expect-error -- an unknown value is not a number.
      const wrong: number = anything;
      assert.strictEqual(wrong, 'a');
    }
  });

  it('should keep an object that can also be what is refused', () => {
    const isNotA = not(hasInterface<{ a: string }>('HasA', { a: isString }));
    const both = { a: 'x', b: 1 };
    const value: { b: number } = both;
    if (!isNotA(value)) {
      const rest: { b: number } = value;
      assert.strictEqual(rest, both);
      // @ts-expect-error -- it is not `never`.
      const wrong: number = value;
      assert.strictEqual(wrong, both);
    }
    // The other members of a union are left as they are.
    const mixed: (Date | { a: string } | string)[] = [{ a: '' }, 'b'];
    const rest = mixed.filter(isNotA);
    rest.push(new Date(0), 'c');
    assert.strictEqual(rest.length, 3);
  });

  it('should keep a pattern that shares values with what is refused', () => {
    const endsInB = (value: unknown): value is `${string}b` =>
      isString(value) && value.endsWith('b');
    const value = 'ab' as `a${string}`;
    if (!not(endsInB)(value)) {
      const rest: `a${string}` = value;
      // @ts-expect-error -- it is not `never`.
      const wrong: number = value;
      assert.strictEqual(rest, wrong);
    }
    // What shares none stays as it is.
    const mixed: ('a' | 1 | symbol)[] = ['a', 1];
    const rest = mixed.filter(not(endsInB));
    rest.push('a', 1);
    assert.strictEqual(rest.length, 4);
  });

  it('should not narrow by a guard that says nothing about the type', () => {
    const isOdd: Guard = (value): value is unknown => value === 1;
    const value = null as string | null;
    if (not(isOdd)(value)) {
      const same: string | null = value;
      assert.strictEqual(same, null);
    } else {
      // @ts-expect-error -- it is not `never`.
      const wrong: number = value;
      assert.fail(String(wrong));
    }
  });

  it('should say what is not expected', () => {
    assert.strictEqual(expectationOf(not(isNumber)), 'not be a number');
    assert.strictEqual(expectationOf(not(unnamed)), 'not be valid');
  });

  it('should show what each word applies to', () => {
    const either = or(isString, isNumber);
    assert.strictEqual(
      expectationOf(not(either)),
      'not (be a string or be a number)'
    );
    assert.strictEqual(
      expectationOf(and(either, unnamed)),
      '(be a string or be a number) and be valid'
    );
    assert.strictEqual(
      expectationOf(not(and(either))),
      'not (be a string or be a number)'
    );
    assert.strictEqual(
      expectationOf(or(and(and(isString, isNumber)), unnamed)),
      '(be a string and be a number) or be valid'
    );
    assert.strictEqual(
      expectationOf(optional(and(isString, isNumber))),
      '(be a string and be a number) or be undefined'
    );
    assert.strictEqual(
      expectationOf(optional(either)),
      'be a string or be a number or be undefined'
    );
    assert.strictEqual(expectationOf(not(or(isString))), 'not be a string');
  });
});

describe('not, given an unknown value', () => {
  it('should leave everything that the other guard refuses', () => {
    for (const value of [null, undefined, 1, {}] as unknown[]) {
      if (not(isString)(value)) {
        // @ts-expect-error -- it can be null, undefined or a number.
        const wrong: object = value;
        const rest: Exclude<Primitive, string> | object = value;
        assert.strictEqual(rest, wrong);
        assert.ok(value === null || typeof value !== 'string');
      } else {
        assert.fail();
      }
      if (not(isOneOf('a'))(value)) {
        // @ts-expect-error -- it can be another string too.
        const wrong: object | number | null | undefined = value;
        assert.strictEqual(wrong, value);
      }
    }
  });
});

describe(optional.name, () => {
  it('should also accept undefined, but not null', () => {
    const guard = optional(isNumber);
    assert.strictEqual(guard(1), true);
    assert.strictEqual(guard(undefined), true);
    assert.strictEqual(guard(null), false);
    assert.strictEqual(guard('1'), false);
    assert.strictEqual(expectationOf(guard), 'be a number or be undefined');
  });

  it('should be told apart from a guard that also accepts undefined', () => {
    const guard: OptionalGuard<number> = optional(isNumber);
    // @ts-expect-error -- nothing says that the property may be left out.
    const other: typeof guard = or(isNumber, isUndefined);
    assert.strictEqual(guard.isOptional, true);
    assert.strictEqual(other.isOptional, undefined);
  });
});

describe(isArrayOf.name, () => {
  it('should check every element, holes included', () => {
    const guard = isArrayOf(isString);
    const value: unknown = ['a', 'b'];
    assert.ok(guard(value));
    const strings: string[] = value;
    assert.strictEqual(strings.length, 2);
    assert.strictEqual(guard([]), true);
    assert.strictEqual(guard(['a', 1]), false);
    assert.strictEqual(guard(new Array(1)), false);
    assert.strictEqual(guard('ab'), false);
    assert.strictEqual(guard({ length: 0 }), false);
    assert.match(expectationOf(guard) ?? '', /^be an Array whose every/);
  });
});

describe(isTupleOf.name, () => {
  it('should check the number of elements and each in its place', () => {
    const guard = isTupleOf(isString, isNumber);
    const value: unknown = ['a', 1];
    assert.ok(guard(value));
    const entry: [string, number] = value;
    assert.strictEqual(entry[1], 1);
    assert.strictEqual(guard(['a']), false);
    assert.strictEqual(guard(['a', 1, 2]), false);
    assert.strictEqual(guard([1, 'a']), false);
    assert.strictEqual(guard({ 0: 'a', 1: 1, length: 2 }), false);
    assert.strictEqual(isTupleOf()([]), true);
    assert.strictEqual(isTupleOf()([1]), false);
    assert.match(expectationOf(guard) ?? '', /^be an Array of 2 .*, then /);
  });
});

describe(isRecordOf.name, () => {
  it('should check every value of a plain object', () => {
    const guard = isRecordOf(isNumber);
    const value: unknown = { a: 1 };
    assert.ok(guard(value));
    const record: Record<string, number> = value;
    assert.strictEqual(record['a'], 1);
    assert.strictEqual(guard({}), true);
    assert.strictEqual(guard(Object.assign(Object.create(null), value)), true);
    assert.strictEqual(guard({ a: 1, b: '2' }), false);
    assert.strictEqual(guard([1]), false);
    assert.strictEqual(guard(new Map([['a', 1]])), false);
    assert.strictEqual(guard(null), false);
    assert.match(expectationOf(guard) ?? '', /^be a plain object whose every/);
  });
});

describe(isOneOf.name, () => {
  it('should not claim every value of a type it was given some of', () => {
    const mixed: (string | number)[] = [1, NaN, 'x'];
    // @ts-expect-error -- 1 is still in there.
    const strings: string[] = mixed.filter(not(isOneOf(NaN)));
    assert.deepStrictEqual(strings, [1, 'x']);
    const flags: boolean[] = [true];
    const some: ('a' | 'b')[] = ['a'];
    const loose: (string | boolean)[] = [false, 'b'];
    // @ts-expect-error -- false is still in there.
    const noFlags: string[] = loose.filter(not(isOneOf(...flags)));
    assert.deepStrictEqual(noFlags, loose);
    const letter = 'b' as 'a' | 'b';
    if (!isOneOf(...some)(letter)) {
      const rest: 'a' | 'b' = letter;
      assert.strictEqual(rest, 'b');
      // @ts-expect-error -- it is not `never`.
      const wrong: number = letter;
      assert.strictEqual(wrong, 'b');
    }
    const either = isOneOf<readonly ['a'] | readonly ['b']>('a');
    if (!either(letter)) {
      // @ts-expect-error -- it is not `never`.
      const wrong: number = letter;
      assert.strictEqual(wrong, 'b');
    }
    const known: Guard<'a' | null> = isOneOf('a', null);
    assert.strictEqual(known(null), true);
    const maybe: (string | null)[] = ['a'];
    const isMaybe: Validator = isOneOf(...maybe);
    const nothing = null as string | null;
    if (!isOneOf(...maybe)(nothing)) {
      const still: string | null = nothing;
      assert.strictEqual(isMaybe(still), false);
    }
    const names: string[] = ['a', 'b'];
    const isName = isOneOf(...names);
    const value = 'c' as string | number;
    if (isName(value)) {
      const name: string = value;
      assert.fail(name);
    } else {
      const rest: string | number = value;
      // @ts-expect-error -- a string that is not a name is left too.
      const wrong: number = value;
      assert.strictEqual(rest, wrong);
    }
  });

  it('should tell a bigint from a type of many', () => {
    type Id = Tagged<bigint, 'Id'>;
    const id = 2n as Id;
    if (!isOneOf(1n as Id)(id)) {
      // @ts-expect-error -- it is not `never`.
      const wrong: number = id;
      assert.strictEqual(wrong, 2n);
    }
    const guard: Guard<1n | true | null | undefined> = isOneOf(
      1n,
      true,
      null,
      undefined
    );
    assert.strictEqual(guard(1n), true);
    assert.strictEqual(guard(2n), false);
  });

  it('should accept the values it is given, and name them', () => {
    const guard: Guard<'light' | 'dark' | 1> = isOneOf('light', 'dark', 1);
    assert.strictEqual(guard('dark'), true);
    assert.strictEqual(guard(1), true);
    assert.strictEqual(guard('1'), false);
    assert.strictEqual(guard(undefined), false);
    assert.strictEqual(expectationOf(guard), "be one of 'light', 'dark', 1");
    assert.strictEqual(isOneOf(NaN)(NaN), true);
    assert.strictEqual(isOneOf()(undefined), false);
    assert.strictEqual(
      expectationOf(isOneOf(Symbol('s'))),
      'be one of Symbol(s)'
    );
    assert.strictEqual(expectationOf(isOneOf(1, 1n)), 'be one of 1, 1n');
  });
});
