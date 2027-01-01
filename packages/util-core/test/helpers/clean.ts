// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import fc from 'fast-check';

import {
  and,
  clean,
  fromJsonSchema,
  fromText,
  hasInterface,
  isArray,
  isArrayOf,
  isBoolean,
  isFunction,
  isNumber,
  isObject,
  isOneOf,
  isRecordOf,
  isString,
  isTupleOf,
  optional,
  or,
  toStandardSchema,
  withConversion,
  withDefault,
  withDescription,
  type Guard,
} from '../../src';

const isValidDate: Guard<Date> = (value): value is Date =>
  value instanceof Date && !Number.isNaN(value.getTime());
isValidDate.expectation = 'be a valid Date';

const isPort: Guard<number> = (value): value is number =>
  Number.isInteger(value) && (value as number) > 0;
isPort.expectation = 'be a port';

const isSettings = hasInterface<{
  PORT: number;
  HOST: string;
  DEBUG: boolean;
  MODE: 'dev' | 'live';
}>('Settings', {
  PORT: fromText(isPort),
  HOST: withDefault(isString, 'localhost'),
  DEBUG: withDefault(fromText(isBoolean), false),
  MODE: isOneOf('dev', 'live'),
});

function checkCleanTypes(value: unknown): void {
  const { value: settings, issues } = clean(isSettings, value);
  if (issues === undefined) void settings.PORT.toFixed();
  const result = clean(withDefault(optional(isString), 'a'), value);
  if (result.issues === undefined) void result.value.length;
  // @ts-expect-error A default has to be right itself.
  withDefault(isString, 1);
  // @ts-expect-error Nor is one that is missing a default.
  withDefault(optional(isString), undefined);
  // @ts-expect-error Only numbers and booleans are read from text.
  fromText(isString);
}
void checkCleanTypes;

function valueOf<T>(guard: Guard<T>, value: unknown): T | undefined {
  const result = clean(guard, value);
  assert.strictEqual(result.issues, undefined);
  return result.value;
}

function pathsOf(guard: Guard, value: unknown): string[] {
  return (clean(guard, value).issues ?? []).map(({ path }) => path.join('.'));
}

describe(clean.name, () => {
  it('should convert, fill in and leave out as the guard says', () => {
    const env = { PORT: '3000', DEBUG: 'false', MODE: 'dev', PATH: '/bin' };
    const given = { ...env };
    assert.deepStrictEqual(valueOf(isSettings, given), {
      PORT: 3000,
      HOST: 'localhost',
      DEBUG: false,
      MODE: 'dev',
    });
    assert.deepStrictEqual(given, env);
    assert.strictEqual(isSettings(given), false);
  });

  it('should say where each wrong part is', () => {
    assert.deepStrictEqual(
      clean(isSettings, { PORT: '0x10', DEBUG: 'yes' }).issues,
      [
        { message: 'Expected value to be a port', path: ['PORT'] },
        { message: 'Expected value to be a boolean', path: ['DEBUG'] },
        {
          message: "Expected value to be one of 'dev', 'live'",
          path: ['MODE'],
        },
      ]
    );
    assert.deepStrictEqual(pathsOf(isSettings, null), ['']);
    assert.deepStrictEqual(pathsOf(isSettings, [1]), [
      'PORT',
      'HOST',
      'DEBUG',
      'MODE',
    ]);
  });

  it('should leave out what is not asked for at any depth', () => {
    interface Role {
      id: number;
    }
    const isUser = hasInterface<{
      name: string;
      born: Date;
      nick?: string | undefined;
      roles: Role[];
    }>('User', {
      name: isString,
      born: withConversion(isValidDate, (value) => new Date(value as string)),
      nick: optional(isString),
      roles: isArrayOf(hasInterface<Role>('Role', { id: isNumber })),
    });
    const text =
      '{"name":"Ada","isAdmin":true,"born":"1815-12-10","roles":[{"id":1,"secret":2}],"__proto__":{"isAdmin":true}}';
    const user = valueOf(isUser, JSON.parse(text));
    assert.deepStrictEqual(user, {
      name: 'Ada',
      born: new Date('1815-12-10'),
      roles: [{ id: 1 }],
    });
    assert.strictEqual('isAdmin' in user, false);
    assert.deepStrictEqual(
      pathsOf(isUser, { name: 1, born: 'soon', roles: [{ id: 'x' }] }),
      ['name', 'born', 'roles.0.id']
    );
  });

  it('should keep a key such as __proto__ as data', () => {
    const value = JSON.parse('{"a":"1","__proto__":"2"}') as unknown;
    const cleaned = valueOf(isRecordOf(fromText(isNumber)), value);
    assert.deepStrictEqual(Object.entries(cleaned ?? {}), [
      ['a', 1],
      ['__proto__', 2],
    ]);
    assert.strictEqual(
      Object.getPrototypeOf(cleaned) === Object.prototype,
      true
    );
  });

  it('should not copy what every object inherits', () => {
    const validators = { a: isNumber, toString: isFunction };
    const isPrintable = hasInterface<object>(
      'Printable',
      validators as Record<never, Guard<never>>
    );
    const cleaned = valueOf(isPrintable, { a: 1, b: 2 });
    assert.deepStrictEqual(Object.keys(cleaned ?? {}), ['a']);
  });

  it('should take together what several guards ask of one value', () => {
    interface A {
      a: number;
      both: { x: number };
    }
    interface B {
      b: string;
      both: { y: number };
    }
    const isFewKeys: Guard<object> = (value): value is object =>
      Object.keys(value as object).length < 9;
    const isBoth = and(
      hasInterface<A>('A', {
        a: fromText(isNumber),
        both: hasInterface<{ x: number }>('X', { x: fromText(isNumber) }),
      }),
      isFewKeys,
      hasInterface<B>('B', {
        b: isString,
        both: hasInterface<{ y: number }>('Y', { y: isNumber }),
      })
    );
    assert.deepStrictEqual(
      valueOf(isBoth, { a: '1', b: 'x', c: 3, both: { x: '1', y: 2, z: 3 } }),
      { a: 1, b: 'x', both: { x: 1, y: 2 } }
    );
    assert.deepStrictEqual(
      valueOf(and(isArrayOf(fromText(isNumber)), isArray), ['1', 2]),
      [1, 2]
    );
  });

  it('should go by the first of several guards that accepts the value', () => {
    const isNumberOrA = or(
      fromText(isNumber),
      hasInterface<{ a: string }>('A', { a: isString }),
      isString
    );
    assert.strictEqual(valueOf(isNumberOrA, '1'), 1);
    assert.strictEqual(valueOf(isNumberOrA, 'one'), 'one');
    assert.deepStrictEqual(valueOf(isNumberOrA, { a: 'x', z: 1 }), { a: 'x' });
    assert.deepStrictEqual(pathsOf(isNumberOrA, { a: 1 }), ['']);
  });

  it('should reach into a tuple, and through optional and a description', () => {
    const isPair = isTupleOf(fromText(isNumber), isString);
    assert.deepStrictEqual(valueOf(isPair, ['1', 'b']), [1, 'b']);
    assert.deepStrictEqual(pathsOf(isPair, ['1', 'b', 'c']), ['']);
    assert.deepStrictEqual(pathsOf(isTupleOf(), [1]), ['']);

    const isMaybe = optional(
      withDescription(isArrayOf(fromText(isNumber)), 'Some numbers')
    );
    assert.deepStrictEqual(valueOf(isMaybe, ['1']), [1]);
    assert.strictEqual(valueOf(isMaybe, undefined), undefined);
  });

  it('should not add a property that may be left out', () => {
    const isNamed = hasInterface<{ name?: string | undefined }>('Named', {
      name: optional(isString),
    });
    assert.deepStrictEqual(valueOf(isNamed, { x: 1 }), {});
    assert.deepStrictEqual(valueOf(isNamed, { name: undefined }), {
      name: undefined,
    });
  });

  it('should keep what a guard says nothing about', () => {
    class Point {
      x = 1;
      double(): number {
        return this.x * 2;
      }
    }
    const isPoint = hasInterface<{ x: number }>('Point', { x: isNumber });
    const point = new Point();
    assert.strictEqual(valueOf(isPoint, point), point);

    const inner = { b: 1 };
    const isLoose = hasInterface<{ a: object }>('Loose', { a: isObject });
    assert.strictEqual(valueOf(isLoose, { a: inner })?.a, inner);

    const isFromSchema = fromJsonSchema({
      type: 'object',
      properties: { a: { type: 'string' } },
    });
    assert.deepStrictEqual(valueOf(isFromSchema, { a: '', b: 1 }), {
      a: '',
      b: 1,
    });
  });

  it('should ask about each level of deep data only a few times', () => {
    let calls = 0;
    const isLeaf: Guard<number> = (value): value is number => {
      calls += 1;
      return isNumber(value);
    };
    const isTree: Guard = or(
      isLeaf,
      and(
        hasInterface<{ of: unknown }>('Tree', () => ({ of: isTree })),
        isObject
      )
    );
    let tree: unknown = 1;
    for (let depth = 0; depth < 40; depth += 1) tree = { of: tree, x: 1 };
    assert.strictEqual(clean(isTree, tree).issues, undefined);
    assert.ok(calls < 10_000, `${calls} calls`);
  });

  it('should give a schema of the finished value', () => {
    const { properties, required } = toStandardSchema(isSettingsPart)[
      '~standard'
    ].jsonSchema.output({ target: 'draft-07' });
    assert.deepStrictEqual(properties, {
      host: { type: 'string' },
      port: { type: 'number' },
    });
    assert.deepStrictEqual(required, ['host', 'port']);
  });
});

const isSettingsPart = hasInterface<{ host: string; port: number }>('Part', {
  host: withDefault(isString, 'localhost'),
  port: fromText(isNumber),
});

describe(fromText.name, () => {
  it('should read decimal numbers and nothing else', () => {
    const read = fromText(isNumber);
    const right = { '1': 1, '-1.5': -1.5, ' 7 ': 7, '1e3': 1000, '.5': 0.5 };
    for (const [text, number] of Object.entries(right)) {
      assert.strictEqual(valueOf(read, text), number);
    }
    for (const text of ['', ' ', 'a', '0x10', '1_000', '1,5', 'NaN', 'true']) {
      assert.strictEqual(clean(read, text).issues?.length, 1, text);
    }
    assert.strictEqual(clean(read, ['7']).issues?.length, 1);
  });

  it('should read true and false and nothing else', () => {
    const read = fromText(isBoolean);
    assert.strictEqual(valueOf(read, 'true'), true);
    assert.strictEqual(valueOf(read, 'false'), false);
    assert.strictEqual(valueOf(read, false), false);
    assert.strictEqual(valueOf(read, 'TRUE'), true);
    assert.strictEqual(valueOf(read, 'False'), false);
    for (const value of ['', '0', 'no', 'T', 0, null]) {
      assert.strictEqual(clean(read, value).issues?.length, 1);
    }
  });
});

describe('clean with objects without a prototype', () => {
  it('should accept what the guard accepts', () => {
    const isNamed = hasInterface<object>('Named', {
      constructor: optional(isString),
    } as object);
    const query = Object.assign(Object.create(null), { a: '1' });
    assert.strictEqual(isNamed(query), true);
    assert.deepStrictEqual(valueOf(isNamed, query), Object.create(null));
  });
});

const environment = (globalThis as { process?: NodeJS.Process }).process?.env;

describe('clean with the environment', { skip: !environment }, () => {
  it('should convert, fill in and leave out as for any other object', () => {
    environment!['OPENINF_TEST_PORT'] = '3000';
    environment!['OPENINF_TEST_SECRET'] = 'hidden';
    try {
      const isConfig = hasInterface('Config', {
        OPENINF_TEST_PORT: fromText(isNumber),
        OPENINF_TEST_HOST: withDefault(isString, 'localhost'),
      });
      assert.deepStrictEqual(valueOf(isConfig, environment), {
        OPENINF_TEST_PORT: 3000,
        OPENINF_TEST_HOST: 'localhost',
      });
      const isText = hasInterface('Text', { OPENINF_TEST_PORT: isString });
      assert.deepStrictEqual(
        valueOf(hasInterface('Host', { env: isText }), { env: environment }),
        { env: { OPENINF_TEST_PORT: '3000' } }
      );
    } finally {
      delete environment!['OPENINF_TEST_PORT'];
      delete environment!['OPENINF_TEST_SECRET'];
    }
  });
});

describe('clean with conversions beside other guards', () => {
  const parse = (value: unknown): unknown => JSON.parse(String(value));
  const isPoint = hasInterface<{ x: number }>('Point', { x: isNumber });

  it('should leave out the same fields wherever the conversion is', () => {
    const isParsed = withConversion(isObject, parse);
    const data = '{"x":1,"isAdmin":true}';
    for (const guard of [
      and(isPoint, isParsed),
      and(isParsed, isPoint),
      and(or(isPoint, isNumber), isParsed),
    ]) {
      assert.deepStrictEqual(clean(guard as Guard<unknown>, data).value, {
        x: 1,
      });
    }
  });

  it('should give the conversion that was accepted', () => {
    const values: unknown[] = [1];
    const isTaken = withConversion(isNumber, () => values.shift());
    assert.strictEqual(clean(or(isTaken, isBoolean), null).value, 1);
    values.push(2);
    assert.strictEqual(
      clean(and(or(isTaken, isBoolean), isNumber), null).value,
      2
    );
  });

  it('should choose for each of two values apart', () => {
    const isOneOrMore = withConversion(
      (value: unknown): value is number => value === 1,
      (value) => (Object.is(value, -0) ? 1 : value)
    );
    assert.deepStrictEqual(
      clean(isArrayOf(or(isOneOrMore, isNumber)), [0, -0]).value,
      [0, 1]
    );
  });

  it('should not make one object of equal text in two places', () => {
    const isParsed = withConversion(isObject, parse);
    const guard = or(isArrayOf(or(isParsed, isNumber)), isNumber);
    const [first, second] = clean(guard, ['{}', '{}']).value as object[];
    assert.deepStrictEqual(first, second);
    assert.notStrictEqual(first, second);
  });
});

describe(withConversion.name, () => {
  it('should convert only what is given and still wrong', () => {
    const given: unknown[] = [];
    const isText = withConversion(isString, (value) => {
      given.push(value);
      return String(value);
    });
    assert.strictEqual(valueOf(isText, 'a'), 'a');
    assert.strictEqual(valueOf(isText, 1), '1');
    assert.strictEqual(clean(isText, undefined).issues?.length, 1);
    assert.deepStrictEqual(given, [1]);
  });

  it('should convert in turn, from the outside in', () => {
    const isList = withConversion(
      withConversion(isArrayOf(fromText(isNumber)), (value) =>
        (value as string).split(',')
      ),
      (value) => (value as { list: string }).list
    );
    assert.deepStrictEqual(valueOf(isList, { list: '1,2' }), [1, 2]);
  });

  it('should report a value that cannot be converted', () => {
    const isParsed = withConversion(isObject, (value) =>
      JSON.parse(value as string)
    );
    assert.deepStrictEqual(valueOf(isParsed, '{"a":1}'), { a: 1 });
    assert.deepStrictEqual(clean(isParsed, '{').issues?.length, 1);
  });
});

describe(withDefault.name, () => {
  it('should fill in for undefined, not for null', () => {
    const isName = withDefault(isString, 'a');
    assert.strictEqual(valueOf(isName, undefined), 'a');
    assert.strictEqual(valueOf(isName, ''), '');
    assert.strictEqual(clean(isName, null).issues?.length, 1);
    assert.strictEqual(isName(undefined), false);
  });

  it('should not share what it fills in', () => {
    const list: string[] = [];
    const isList = withDefault(isArrayOf(isString), list);
    valueOf(isList, undefined)?.push('a');
    assert.deepStrictEqual(valueOf(isList, undefined), []);
  });

  it('should keep what was given when another guard fills something in', () => {
    const guard = and(
      or(
        hasInterface<object>('A', { a: isNumber } as object),
        hasInterface<object>('B', { b: isNumber } as object)
      ),
      hasInterface<object>('Filled', { a: withDefault(isNumber, 0) } as object)
    );
    assert.deepStrictEqual(valueOf(guard, { b: 1 }), { a: 0, b: 1 });
  });

  it('should fill in for a guard that lets a value be missing', () => {
    const isName = withDefault(optional(isString), 'a');
    const isNamed = hasInterface<{ name: string }>('Named', { name: isName });
    assert.deepStrictEqual(valueOf(isNamed, {}), { name: 'a' });
    assert.strictEqual(isNamed({}), false);
    assert.strictEqual(isName(undefined), false);
  });
});

const guardsOf = (...leaves: Guard[]): fc.Arbitrary<Guard> =>
  fc.letrec<{ guard: Guard }>((tie) => ({
    guard: fc.oneof(
      { depthSize: 'medium', withCrossShrink: true },
      fc.constantFrom(...leaves),
      tie('guard').map((each) => isArrayOf(each)),
      tie('guard').map((each) => isRecordOf(each)),
      tie('guard').map((each) => optional(each)),
      fc.array(tie('guard'), { maxLength: 3 }).map((each) => or(...each)),
      fc.array(tie('guard'), { maxLength: 2 }).map((each) => and(...each)),
      fc
        .array(tie('guard'), { maxLength: 2 })
        .map((each) => isTupleOf(...each)),
      fc
        .dictionary(fc.constantFrom('a', 'b', '__proto__'), tie('guard'))
        .map((each) =>
          hasInterface<object>('Some', each as Record<never, Guard<never>>)
        )
    ),
  })).guard;

const plain = [isString, isNumber, isBoolean, isObject, isArray];
const converting = [
  fromText(isNumber),
  fromText(isBoolean),
  withDefault(isNumber, 0),
];

const json = fc.letrec<{ json: unknown }>((tie) => ({
  json: fc.oneof(
    { depthSize: 'medium', withCrossShrink: true },
    fc.constantFrom(null, true, 0, 1.5, '', 'a', '1', 'false'),
    fc.array(tie('json'), { maxLength: 3 }),
    fc.dictionary(fc.constantFrom('a', 'b', 'c', '__proto__'), tie('json'))
  ),
})).json;

describe('cleaning generated data', () => {
  it('should give a value that is accepted, or say why not', () => {
    fc.assert(
      fc.property(guardsOf(...plain, ...converting), json, (guard, value) => {
        const before = JSON.stringify(value);
        const result = clean(guard, value);
        assert.strictEqual(JSON.stringify(value), before);
        if (result.issues === undefined) {
          assert.strictEqual(guard(result.value), true);
        } else {
          assert.ok(result.issues.length > 0);
        }
      }),
      { numRuns: 1500 }
    );
  });

  // A value that was converted or filled in can suit an earlier choice of `or`.
  it('should have nothing left to do where nothing is converted', () => {
    fc.assert(
      fc.property(guardsOf(...plain), json, (guard, value) => {
        const result = clean(guard, value);
        if (guard(value)) assert.strictEqual(result.issues, undefined);
        if (result.issues !== undefined) return;
        assert.deepStrictEqual(clean(guard, result.value), result);
      }),
      { numRuns: 1500 }
    );
  });
});
