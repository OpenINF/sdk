/**
 * @file Compares every published guard with the JSON Schema it gives.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/json-schemas-agree.test
 */

// A JSON Schema tells somebody else, often a language model, what a guard will
// take. One that says too little has them send what is refused, and one that
// says too much keeps them from sending what is fine. Neither shows in the type
// system or in the library that passes it on, so a validator that has nothing to
// do with this project is asked about the same values as the guard. A guard may
// only be without one if it takes nothing that JSON can hold.
import { deepStrictEqual } from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import { Ajv, type Options, type ValidateFunction } from 'ajv';
import { Ajv2020 } from 'ajv/dist/2020.js';
import fc from 'fast-check';

type Guard = ((value: unknown) => boolean) & { jsonSchema?: unknown };
type Maker = (...args: any[]) => Guard;
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const require = createRequire(import.meta.url);
const packages = new URL('../packages/', import.meta.url);

function load(directory: string): Record<string, unknown> {
  return require(fileURLToPath(new URL(directory, packages))) as Record<
    string,
    unknown
  >;
}

const core = load('util-core');
const guards = core as Record<string, Guard>;
const makers = core as Record<string, Maker>;
const toStandardSchema = core['toStandardSchema'] as (guard: Guard) => {
  '~standard': {
    jsonSchema: { input(options: { target: string }): Record<string, unknown> };
  };
};

const options: Options = {
  logger: false,
  strict: false,
  validateFormats: false,
};
const versions = [
  ['draft-07', new Ajv(options)],
  ['draft-2020-12', new Ajv2020(options)],
] as const;

function validatorsOf(guard: Guard): (readonly [string, ValidateFunction])[] {
  const { jsonSchema } = toStandardSchema(guard)['~standard'];
  return versions.map(([target, ajv]) => {
    // Without its address, or each schema would be kept under it.
    const { $schema: _, ...schema } = jsonSchema.input({ target });
    return [target, ajv.compile(schema)];
  });
}

/** Two sides of every limit that a guard for a number has, among others. */
const values: Json[] = [
  null,
  true,
  false,
  ...[0, 1, 2, 3, 1.5, 0.5, 1e21, Number.MIN_VALUE, Number.MAX_SAFE_INTEGER],
  ...[2 ** 7, 2 ** 8, 2 ** 15, 2 ** 16, 2 ** 31, 2 ** 32, 2 ** 53].flatMap(
    (limit) => [limit - 1, limit]
  ),
  ...[1, 2, 1.5, 0.5, 1e21, 2 ** 7, 2 ** 15, 2 ** 31, 2 ** 53].flatMap(
    (limit) => [-limit, -limit - 1]
  ),
  ...['', ' ', '\n\u3000\ufeff', 'a', ' a ', 'b', 'a.b', '1', '\ud800', '😀'],
  ...['a@b.c', 'a@b', 'https://example.com', '{"a":1}'],
  ...['string', 'Map', 'Uint8Array'],
  ...[[], [null], ['a'], ['a', 1], [1, 'a'], ['a', 1, 1], [[]]],
  ...[{}, { a: 'a' }, { a: 1 }, { a: null }, { b: 'a' }, { a: 'a', b: 1 }],
  ...[{ name: 'a' }, { name: 1 }, { length: 1 }, { length: -1 }],
];

/** What to call a function with that makes a guard. */
const argumentsFor: Record<string, unknown[][]> = {
  hasProperties: [
    [{ a: guards['isString'] }],
    [{ a: makers['optional']?.(guards['isString']) }],
  ],
  isIntegerInRange: [[0, 2], [-Infinity, 2 ** 31 - 1], [1]],
  isMatch: [[/^a/], [/\.b$/g], [/^.$/u]],
  isNumberInRange: [[0.5, 1.5], [-Infinity, 1e21], [-1.5]],
  isObjectOfType: [['Array'], ['Object']],
  isOfType: [['boolean'], ['number'], ['string']],
  isStringContaining: [['a'], ['.'], [''], ['😀']],
  isStringNotContaining: [['a'], ['.'], [''], ['😀']],
  isStringOfLength: [[0, 1], [1, 1], [2, 3], [1], [3, 5]],
};

/**
 * The guards that JSON Schema has no words for. Theirs says what comes nearest,
 * and lets through some of what they refuse.
 */
const inexact = new Set([
  'isEmail',
  'isJSONString',
  'isNumericString',
  'isURLString',
  'isWellFormedString',
]);

for (const directory of readdirSync(packages)) {
  test(`the guards of ${directory} agree with their JSON Schema`, () => {
    const faults = Object.entries(load(directory)).flatMap(
      ([name, exported]) => {
        if (typeof exported !== 'function') return [];
        const itself = exported as Guard;
        const found =
          argumentsFor[name]?.map((list) => (exported as Maker)(...list)) ??
          ('expectation' in itself ? [itself] : []);
        return found.flatMap((guard) => {
          if (guard.jsonSchema === undefined) {
            return values
              .filter((value) => guard(value))
              .map((value) => `${name}, none: ${JSON.stringify(value)}`);
          }
          return validatorsOf(guard).flatMap(([target, validate]) =>
            values
              .filter((value) => {
                const answer = guard(value);
                if (answer === validate(value)) return false;
                if (!answer) return !inexact.has(name);
                // An array is an object too, but nobody who asks for an object
                // means one.
                const { type } = validate.schema as { type?: unknown };
                return !(Array.isArray(value) && type === 'object');
              })
              .map((value) => `${name}, ${target}: ${JSON.stringify(value)}`)
          );
        });
      }
    );
    deepStrictEqual(faults, []);
  });
}

const numbers = load('util-number') as Record<string, Guard>;
const strings = load('util-string') as Record<string, Guard>;
const arrays = load('util-array') as Record<string, Guard>;
const { isStringContaining, isStringNotContaining } = load(
  'util-string'
) as Record<string, Maker>;
const hasProperties = load('util-object')['hasProperties'] as Maker;
const isMatch = load('assert')['isMatch'] as Maker;

// No pattern can say this, so the schema may let through more than the guard.
test('a guard for half of a character is never stricter in its JSON Schema', () => {
  const ofHalf = [
    isStringContaining!('\ud83d'),
    isStringNotContaining!('\ud83d'),
  ];
  for (const guard of ofHalf) {
    for (const [target, validate] of validatorsOf(guard)) {
      const refused = [...values, '\ud83d', 'a\ud83d'].filter(
        (value) => guard(value) && !validate(value)
      );
      deepStrictEqual(refused, [], target);
    }
  }
});

test('guards that use the same name for a part agree with their JSON Schema', () => {
  const [isYes, isNo] = [true, false].map((only) => {
    const guard: Guard = (value) => value === only;
    guard.jsonSchema = {
      $defs: { it: { $anchor: 'it', const: only } },
      $ref: '#it',
    };
    return guard;
  });
  const isPair = makers['isTupleOf']!(isYes, isNo);
  for (const [target, validate] of validatorsOf(isPair)) {
    deepStrictEqual(validate([true, false]), true, target);
    deepStrictEqual(validate([true, true]), false, target);
    deepStrictEqual(validate([false, false]), false, target);
  }
});

/** Guards of one's own, whose JSON Schema refers to a part of itself. */
const isText: Guard = (value) => typeof value === 'string';
isText.jsonSchema = {
  $defs: { text: { type: 'string' } },
  $ref: '#/$defs/text',
};
const isWholeOrNumber: Guard = (value) => typeof value === 'number';
isWholeOrNumber.jsonSchema = { type: ['number', 'integer'] };
const isNothing: Guard = () => false;
isNothing.jsonSchema = () => ({ allOf: [false] });
const isNest: Guard = (value) => Array.isArray(value) && value.every(isNest);
isNest.jsonSchema = { type: 'array', items: { $ref: '#' } };

/** Any guard that is made from others, some levels deep, or a simple one. */
const { guard: anyGuard } = fc.letrec<{ guard: Guard; several: Guard[] }>(
  (tie) => {
    const made = (name: string) => tie('guard').map((g) => makers[name]!(g));
    const joined = (name: string) =>
      tie('several').map((list) => makers[name]!(...list));
    const key = fc.constantFrom('a', 'b', 'c');
    return {
      guard: fc.oneof(
        { depthSize: 'medium', withCrossShrink: true },
        fc
          .constantFrom(
            ...['isAny', 'isArray', 'isBoolean', 'isNonNullish', 'isNull'],
            ...['isNullish', 'isNumber', 'isObject', 'isPrimitive', 'isString'],
            ...['isUndefined', 'isDefined', 'isObjectLike']
          )
          .map((name) => guards[name]!),
        fc.constantFrom(
          ...['isInteger', 'isPositive', 'isNonNegative', 'isUint8'].map(
            (name) => numbers[name]!
          ),
          ...['isEmptyString', 'isNonEmptyString', 'isBlankString'].map(
            (name) => strings[name]!
          ),
          ...[/a/, /b/, /^integer$/, /number/].map((it) => isMatch(it)),
          arrays['isNonEmptyArray']!,
          arrays['isEmptyArray']!,
          isText,
          isWholeOrNumber,
          isNothing,
          isNest
        ),
        fc
          .array(fc.constantFrom('a', 'b', 1, true, null, undefined))
          .map((list) => makers['isOneOf']!(...list)),
        made('isArrayOf'),
        made('isRecordOf'),
        made('optional'),
        tie('guard').map((g) => makers['withDescription']!(g, 'A value')),
        tie('guard').map((g) => makers['withConversion']!(g, String)),
        tie('guard').map((g) => makers['withDefault']!(g, null)),
        joined('and'),
        joined('or'),
        joined('isTupleOf'),
        // `name` is there to tell an object from an array.
        fc
          .tuple(fc.dictionary(key, tie('guard')), fc.boolean())
          .map(([properties, isRecursive]) => {
            const made: Guard = makers['hasInterface']!('A', () => ({
              name: guards['isString'],
              ...properties,
              ...(isRecursive && { a: makers['optional']!(made) }),
            }));
            return made;
          }),
        // Every object has a `toString`, but few hold one.
        fc
          .tuple(tie('guard'), tie('guard'), fc.boolean())
          .map(([a, toString, isOptional]) =>
            hasProperties({
              name: guards['isString'],
              a,
              toString: isOptional ? makers['optional']!(toString) : toString,
            })
          )
      ),
      several: fc.array(tie('guard'), { maxLength: 3 }),
    };
  }
);

const jsonWith = (...keys: string[]) =>
  fc.letrec<{ json: Json }>((tie) => ({
    json: fc.oneof(
      { depthSize: 'medium', withCrossShrink: true },
      fc.constantFrom<Json[]>(
        ...[null, true, false, 0, 1, -1, 1.5, 256],
        ...['', ' ', 'a', 'b', 'ab', 'integer', 'number']
      ),
      fc.array(tie('json'), { maxLength: 3 }),
      fc.dictionary(
        fc.constantFrom(...keys),
        tie('json'),
        // As `JSON.parse` makes them.
        { noNullPrototype: true }
      )
    ),
  })).json;
const json = jsonWith('a', 'b', 'c', 'name', 'toString');
// Ajv calls the `toString` of an object that it compares with another, and takes
// an object for one that has it.
const comparable = jsonWith('a', 'b', 'c', 'name');

test('guards made from others agree with their JSON Schema', () => {
  fc.assert(
    fc.property(
      anyGuard,
      fc.array(json, { minLength: 20, maxLength: 20 }),
      (guard, several) => {
        for (const [target, validate] of validatorsOf(guard)) {
          for (const value of several) {
            deepStrictEqual(
              validate(value),
              guard(value),
              `${target}: ${JSON.stringify(value)}, ${JSON.stringify(validate.schema)}`
            );
          }
        }
      }
    ),
    { numRuns: 100 }
  );
});

/**
 * A schema of somebody else's, some levels deep, that may refer to itself. It has
 * no `contains`, because Ajv takes an empty array for one beside `prefixItems`.
 */
const { schema: anySchema } = fc.letrec<{ schema: unknown }>((tie) => {
  const some = fc.array(tie('schema'), { minLength: 1, maxLength: 3 });
  const count = fc.nat({ max: 3 });
  const key = fc.constantFrom('a', 'b', 'c', 'name');
  const type = fc.constantFrom(
    ...['array', 'boolean', 'integer', 'null', 'number', 'object', 'string']
  );
  return {
    schema: fc.oneof(
      { depthSize: 'small', withCrossShrink: true },
      fc.record(
        {
          type: fc.oneof(
            type,
            fc.uniqueArray(type, { minLength: 1, maxLength: 3 })
          ),
          minLength: count,
          maxLength: count,
          pattern: fc.constantFrom('a', '^b', '^.$'),
          minimum: count,
          exclusiveMaximum: count,
          multipleOf: fc.constantFrom(1, 2, 0.5),
        },
        { requiredKeys: [] }
      ),
      fc.record(
        {
          properties: fc.dictionary(key, tie('schema'), { maxKeys: 3 }),
          patternProperties: fc.dictionary(
            fc.constantFrom('a', '^n'),
            tie('schema')
          ),
          additionalProperties: tie('schema'),
          propertyNames: tie('schema'),
          required: fc.uniqueArray(key, { maxLength: 2 }),
          minProperties: count,
          maxProperties: count,
        },
        { requiredKeys: [] }
      ),
      fc.record(
        {
          prefixItems: some,
          items: tie('schema'),
          minItems: count,
          maxItems: count,
          uniqueItems: fc.boolean(),
        },
        { requiredKeys: [] }
      ),
      fc.record(
        {
          allOf: some,
          anyOf: some,
          oneOf: some,
          // Ajv trips over a `not` of what is always true, unless it is wrapped.
          not: tie('schema').map((each) => ({ allOf: [each] })),
        },
        { requiredKeys: [] }
      ),
      fc.record({
        enum: fc.uniqueArray(comparable, {
          minLength: 1,
          maxLength: 3,
          comparator: isDeepStrictEqual,
        }),
      }),
      fc.record({ const: comparable }),
      // Inside something, so that it does not lead straight back to itself.
      fc
        .constantFrom('items', 'contains', 'additionalProperties')
        .map((keyword) => ({ [keyword]: { $ref: '#' } })),
      fc.boolean()
    ),
  };
});

test('a guard from one build gives its JSON Schema through the other', () => {
  const other = load('util-core/dist/esm/index.mjs');
  const old = { items: [{ type: 'string' }], additionalItems: false };
  const recent = { prefixItems: [{ type: 'string' }], items: false };
  for (const [from, to] of [
    [core, other],
    [other, core],
  ] as const) {
    const make = from['fromJsonSchema'] as Maker;
    const convert = to['toStandardSchema'] as typeof toStandardSchema;
    for (const guard of [make(old), make(recent)]) {
      const { jsonSchema } = convert(guard)['~standard'];
      for (const [target, wanted] of [
        ['draft-07', old],
        ['draft-2020-12', recent],
      ] as const) {
        const { $schema: _, ...schema } = jsonSchema.input({ target });
        deepStrictEqual(schema, wanted);
      }
    }
  }
});

test('guards made from a JSON Schema agree with it', () => {
  const ajv = new Ajv2020(options);
  fc.assert(
    fc.property(
      anySchema,
      fc.array(comparable, { minLength: 20, maxLength: 20 }),
      (schema, several) => {
        const guard = makers['fromJsonSchema']!(schema);
        const validators = [
          ['itself', ajv.compile(schema as object)] as const,
          ...validatorsOf(guard),
          ...validatorsOf(makers['isTupleOf']!(guard)).map(
            ([target, validate]) =>
              [`part, ${target}`, (value: Json) => validate([value])] as const
          ),
        ];
        for (const [name, validate] of validators) {
          for (const value of several) {
            deepStrictEqual(
              guard(value),
              validate(value),
              `${name}: ${JSON.stringify(value)}, ${JSON.stringify(schema)}`
            );
          }
        }
      }
    ),
    { numRuns: 100 }
  );
});
