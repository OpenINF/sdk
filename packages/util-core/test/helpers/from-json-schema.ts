// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  fromJsonSchema,
  hasInterface,
  isArrayOf,
  optional,
  toStandardSchema,
  type FromJsonSchema,
  type Guard,
  type GuardedType,
  type JsonSchema,
  type Validator,
} from '../../src';

type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
const isType = <T extends true>(..._: T[]): void => undefined;

const isQuery = fromJsonSchema({
  type: 'object',
  properties: {
    city: { type: 'string', minLength: 1 },
    days: { type: 'integer', minimum: 1, maximum: 7 },
    units: { enum: ['metric', 'imperial'] },
  },
  required: ['city'],
  additionalProperties: false,
});

function issues(guard: Validator, value: unknown): [string, string][] {
  const result = toStandardSchema(guard)['~standard'].validate(value);
  return (result.issues ?? []).map(({ message, path }) => [
    path.map(String).join('.'),
    message.replace('Expected value to ', ''),
  ]);
}

function schemaOf(guard: Validator, target = 'draft-2020-12'): JsonSchema {
  const { $schema: _, ...schema } = toStandardSchema(guard)[
    '~standard'
  ].jsonSchema.input({ target });
  return schema;
}

function refuses(schema: unknown, message: RegExp): void {
  assert.throws(() => fromJsonSchema(schema as JsonSchema), {
    name: 'TypeError',
    message,
  });
}

describe(fromJsonSchema.name, () => {
  it('should accept what the schema accepts', () => {
    assert.ok(isQuery({ city: 'Oslo' }));
    assert.ok(isQuery({ city: 'Oslo', days: 7, units: 'metric' }));
    assert.ok(isQuery({ city: 'Oslo', days: undefined, other: undefined }));
    assert.ok(!isQuery({ city: 'Oslo', days: 8 }));
    assert.ok(!isQuery({ city: 'Oslo', other: 1 }));
    assert.ok(!isQuery([]));
    assert.ok(!isQuery(null));
  });

  it('should say what is wrong and where, every part of it', () => {
    assert.deepStrictEqual(issues(isQuery, { days: 9, other: 1 }), [
      ['days', 'be at most 7'],
      ['city', 'be a string'],
      ['other', 'be left out'],
    ]);
    assert.deepStrictEqual(issues(isQuery, 'Oslo'), [['', 'be an object']]);
    assert.deepStrictEqual(
      issues(isArrayOf(isQuery as Guard), [{ city: '' }]),
      [['0.city', 'have at least 1 character']]
    );
    assert.deepStrictEqual(
      issues(fromJsonSchema({ required: ['a', 'b'] }), { a: 1 }),
      [['b', 'be present']]
    );
    assert.deepStrictEqual(
      issues(
        fromJsonSchema({
          type: 'object',
          anyOf: [{ required: ['email'] }, { required: ['phone'] }],
        }),
        {}
      ),
      [['', "have 'email' or have 'phone'"]]
    );
    assert.deepStrictEqual(
      issues(fromJsonSchema({ type: ['string', 'null'], maxLength: 2 }), 1),
      [['', 'be a string or be null']]
    );
    assert.deepStrictEqual(
      issues(fromJsonSchema({ oneOf: [{ const: 1 }, { minimum: 1 }] }), 1),
      [['', 'meet exactly one of these: be 1 or be at least 1']]
    );
  });

  it('should take its type from the schema', () => {
    isType<
      Same<
        GuardedType<typeof isQuery>,
        {
          city: string;
          days?: number | undefined;
          units?: 'metric' | 'imperial' | undefined;
        }
      >
    >();
    isType<
      Same<
        FromJsonSchema<{
          type: 'array';
          items: { anyOf: [{ type: 'string' }, { type: ['integer', 'null'] }] };
        }>,
        (string | number | null)[]
      >
    >();
    isType<
      Same<
        FromJsonSchema<{
          type: 'object';
          properties: { a: { const: 1 } };
          required: ['a', 'b'];
          anyOf: [{ required: ['c'] }, { minProperties: 2 }];
        }>,
        { a: 1; b: unknown }
      >
    >();
    isType<Same<FromJsonSchema<{ type: 'object' }>, Record<string, unknown>>>();
    isType<
      Same<
        FromJsonSchema<{
          type: 'object';
          additionalProperties: { type: 'number' };
        }>,
        Record<string, number | undefined>
      >
    >();
    isType<Same<FromJsonSchema<false>, never>>();
    // Neither says which values it is for.
    isType<Same<FromJsonSchema<{ properties: { a: true } }>, unknown>>();
    isType<Same<FromJsonSchema<{ $ref: '#/$defs/a' }>, unknown>>();
    isType<Same<FromJsonSchema<any>, unknown>>();
    isType<Same<FromJsonSchema<JsonSchema>, unknown>>();
    isType<
      Same<
        FromJsonSchema<{ type: 'array'; prefixItems: [true]; items: false }>,
        unknown[]
      >
    >();

    // The compiler knows that names are required, but not which.
    const required: string[] = ['a'];
    const isPart = fromJsonSchema({
      type: 'object',
      properties: { a: { type: 'string' }, b: { type: 'string' } },
      required,
    });
    isType<
      Same<
        GuardedType<typeof isPart>,
        { a?: string | undefined; b?: string | undefined }
      >
    >();
  });

  it('should only promise what the schema says for certain', () => {
    interface Part<TRequired> {
      type: 'object';
      properties: { a: { type: 'string' }; b: { type: 'string' } };
      required: TRequired;
    }
    interface Neither {
      a?: string | undefined;
      b?: string | undefined;
    }
    type IsNeither<T> = Same<
      FromJsonSchema<Part<T>>,
      { [K in keyof Neither]: Neither[K] }
    >;
    isType<IsNeither<('a' | 'b')[]>>();
    isType<IsNeither<['a' | 'b']>>();
    isType<IsNeither<['a'] | ['b']>>();
    isType<IsNeither<['a'?]>>();
    isType<IsNeither<[`${string}a`]>>();
    isType<IsNeither<[]>>();
    isType<
      Same<FromJsonSchema<Part<readonly ['a', 'b']>>, { a: string; b: string }>
    >();
    isType<
      Same<
        FromJsonSchema<{
          type: 'object';
          properties: Record<string, { type: 'string' }>;
        }>,
        {}
      >
    >();
    isType<
      Same<
        FromJsonSchema<{
          type: 'array';
          prefixItems?: [true];
          items: { type: 'string' };
        }>,
        unknown[]
      >
    >();
    isType<Same<FromJsonSchema<{ const: 1 | undefined }>, unknown>>();
    // An object without them inherits something else.
    isType<
      Same<
        FromJsonSchema<{
          type: 'object';
          properties: {
            constructor: { type: 'string' };
            toString: { type: 'string' };
            valueOf: { type: 'string' };
          };
          required: ['valueOf'];
        }>,
        { valueOf: string; constructor?: unknown; toString?: unknown }
      >
    >();
  });

  it('should look at the items of an array, not at its methods', () => {
    const list: unknown[] = [1, 1];
    Object.assign(list, {
      map: () => [],
      slice: () => [],
      some: () => true,
      [Symbol.iterator]: () => [].values(),
    });
    assert.ok(!fromJsonSchema({ items: { type: 'string' } })(list));
    assert.ok(!fromJsonSchema({ contains: { type: 'string' } })(list));
    assert.ok(!fromJsonSchema({ uniqueItems: true })(list));
    assert.ok(!fromJsonSchema({ uniqueItems: true })([list, [1, 1]]));
    const run = Object.assign(() => 1, { toString: () => Symbol('a') });
    assert.ok(fromJsonSchema({ uniqueItems: true })([run]));
  });

  it('should let the type be stated for a schema that is only read later', () => {
    const schema = JSON.parse('{ "type": "string" }') as JsonSchema;
    const isName = fromJsonSchema(schema) as Guard<string>;
    const value: unknown = 'Ada';
    assert.ok(isName(value) && value.toUpperCase() === 'ADA');
  });

  it('should refuse what it cannot check, and say where', () => {
    refuses({ type: 'string', minSize: 1 }, /at '#' .*, but got 'minSize'/);
    refuses(
      { properties: { a: { items: { if: true } } } },
      /at '#\/properties\/a\/items' .*, but got 'if'/
    );
    for (const keyword of [
      'unevaluatedProperties',
      'dependentRequired',
      'dependencies',
      'minContains',
      '$anchor',
      '$dynamicRef',
      'nullable',
      'constructor',
      '__proto__',
    ]) {
      refuses(JSON.parse(`{ "${keyword}": 1 }`), /keywords that a guard/);
    }
    fromJsonSchema({ 'x-order': 1, title: 'A', default: 1, examples: [1] });
  });

  it('should refuse a keyword with a value that makes no sense', () => {
    for (const schema of [
      { type: 'text' },
      { type: 1 },
      { type: null },
      { type: [] },
      { properties: null },
      { patternProperties: null },
      { anyOf: [] },
      { enum: 'a' },
      { required: 'a' },
      { required: [1] },
      { properties: [] },
      { properties: { a: 1 } },
      { patternProperties: { '(': true } },
      { pattern: '(' },
      { pattern: /a/ },
      { minLength: '1' },
      { maxItems: -1 },
      { minimum: '1' },
      { exclusiveMinimum: true },
      { multipleOf: 0 },
      { uniqueItems: 1 },
      { anyOf: {} },
      { prefixItems: {} },
      { items: 1 },
      { format: 1 },
      { $schema: 'http://json-schema.org/draft-04/schema#' },
      { properties: { a: { $id: 'a' } } },
    ]) {
      refuses(schema, /^Expected JSON Schema at '#/);
    }
    refuses(
      undefined,
      /at '#' to have only what JSON can hold, but got \[object Undefined\]/
    );
  });

  it('should read definitions that no $ref leads to', () => {
    refuses({ $defs: null }, /an object as \$defs/);
    refuses({ definitions: { a: 1 } }, /at '#\/definitions\/a'/);
    refuses({ $defs: { a: { if: true } } }, /at '#\/\$defs\/a' .* 'if'/);
    assert.ok(fromJsonSchema({ $defs: { a: false } })(1));
  });

  it('should refuse a value that JSON would change', () => {
    for (const value of [
      NaN,
      -Infinity,
      new Date(0),
      new Map(),
      () => 1,
      Symbol('a'),
      { toJSON: () => 1 },
    ]) {
      const message = /only what JSON can hold/;
      refuses({ const: value }, message);
      refuses({ items: { enum: [1, value] } }, message);
      refuses({ const: { a: [value] } }, message);
    }
    refuses({ enum: [undefined] }, /but got \[object Undefined\]/);
    refuses({ const: { constructor: undefined } }, /\[object Undefined\]/);
    assert.ok(fromJsonSchema({ const: undefined })(1));
    assert.ok(fromJsonSchema({ const: { a: [null] } })({ a: [null] }));
    assert.ok(fromJsonSchema({ properties: { const: { type: 'null' } } })({}));
    for (const name of ['const', 'enum', 'default', 'x-a']) {
      const isNothing = fromJsonSchema({
        properties: { [name]: { const: undefined, type: 'null' } },
      });
      assert.ok(isNothing({ [name]: null }));
      assert.ok(!isNothing({ [name]: 1 }));
      refuses({ properties: { [name]: { const: NaN } } }, /const' .* NaN/);
    }
    refuses({ minimum: NaN }, /at '#\/minimum' .*, but got NaN/);
    refuses({ required: ['a', undefined] }, /at '#\/required\/1'/);
    refuses({ properties: new Map() }, /at '#\/properties' .* \[object Map\]/);
    const around: Record<string, unknown> = {};
    around['items'] = around;
    refuses(around, /at '#\/items'/);
    refuses({ default: new Date(0) }, /at '#\/default' .* \[object Date\]/);
    refuses({ 'x-run': () => 1 }, /at '#\/x-run' .* \[object Function\]/);
    const noted = fromJsonSchema({ default: { a: undefined, b: [1] } });
    assert.deepStrictEqual(noted.jsonSchema, { default: { b: [1] } });
  });

  it('should read the schema that its type comes from, not its toJSON', () => {
    const toJSON = (): never => assert.fail('asked its toJSON');
    const schema = Object.defineProperty({ type: 'string' }, 'toJSON', {
      value: toJSON,
    });
    for (const each of [schema, { default: schema, allOf: [schema] }]) {
      assert.ok(fromJsonSchema(each)('a'));
      assert.ok(!fromJsonSchema(each)(1));
    }
    refuses({ type: 'string', toJSON }, /at '#\/toJSON'/);
    refuses({ items: { type: 'string', toJSON } }, /at '#\/items\/toJSON'/);
    const isNamed = fromJsonSchema({
      properties: { toJSON: { type: 'null' } },
    });
    assert.ok(!isNamed({ toJSON: 1 }));
  });

  it('should ask for a guard for a format', () => {
    refuses({ format: 'email' }, /`formats` .*, but got 'email'/);
    refuses({ format: 'toString' }, /`formats`/);
    // Whether it is about strings or numbers cannot be told.
    const small = { int8: (value: unknown) => Math.abs(value as number) < 128 };
    for (const schema of [
      { allOf: [{ type: 'integer' }], format: 'int8' },
      { type: 'object', format: 'int8' },
    ]) {
      assert.throws(
        () => fromJsonSchema(schema as JsonSchema, { formats: small }),
        /a type of string or number beside a format/
      );
    }

    const isAt = (value: unknown): boolean => String(value).includes('@');
    isAt.expectation = 'be an email address';
    const isContact = fromJsonSchema(
      { type: ['string', 'number'], format: 'email' },
      { formats: { email: isAt } }
    );
    assert.ok(isContact('a@b.c'));
    assert.ok(isContact(1));
    assert.deepStrictEqual(issues(isContact, 'a'), [
      ['', 'be an email address'],
    ]);

    const isSmall = fromJsonSchema(
      { type: 'integer', format: 'int8' },
      { formats: { int8: (value) => Math.abs(value as number) < 128 } }
    );
    assert.ok(isSmall(1));
    assert.ok(!isSmall(128));
  });

  it('should follow a $ref, also one that leads around', () => {
    const isTree = fromJsonSchema({
      type: 'object',
      properties: {
        name: { $ref: '#/$defs/a~1b%25' },
        children: { type: 'array', items: { $ref: '#' } },
      },
      required: ['name'],
      $defs: { 'a/b%': { type: 'string' } },
    });
    assert.ok(isTree({ name: 'a', children: [{ name: 'b' }] }));
    assert.deepStrictEqual(
      issues(isTree, { name: 'a', children: [{ name: 'b', children: [{}] }] }),
      [['children.0.children.0.name', 'be a string']]
    );

    const isNumber = fromJsonSchema({
      $ref: '#/$defs/a/properties%2Fb',
      $defs: {
        a: { properties: { b: { type: 'number' } } },
      },
    });
    assert.ok(isNumber(1));
    assert.ok(!isNumber('a'));

    const data = { 'x-parts': { a: true }, default: { a: true } };
    refuses({ ...data, properties: { a: { $ref: '#/x-parts/a' } } }, /a \$ref/);
    refuses({ ...data, properties: { a: { $ref: '#/default/a' } } }, /a \$ref/);
    const isNamed = fromJsonSchema({
      ...data,
      properties: {
        'x-a': { type: 'number' },
        a: { $ref: '#/properties/x-a' },
      },
    });
    assert.ok(isNamed({ a: 1 }));
    assert.ok(!isNamed({ a: 'a' }));

    for (const $ref of [
      ...['#/$defs/b', '#a', 'a.json', '#/%', '#/toString', 1],
      'https://example.com/schema.json',
    ]) {
      refuses({ $ref }, /have a \$ref to a part of the same schema/);
    }
  });

  it('should refuse a schema that only leads back to itself', () => {
    refuses({ $ref: '#' }, /leads back to itself/);
    refuses({ contains: { anyOf: [{ $ref: '#/contains' }] } }, /leads back/);
    refuses(
      {
        // Reached first as a property, where it does no harm.
        properties: { a: { $ref: '#/$defs/a' } },
        allOf: [{ $ref: '#/$defs/a' }],
        $defs: { a: { anyOf: [true, { not: { $ref: '#' } }] } },
      },
      /leads back to itself/
    );
  });

  it('should tell what an object holds from what it inherits', () => {
    const isNamed = fromJsonSchema({ required: ['toString'] });
    assert.ok(!isNamed({}));
    assert.ok(isNamed({ toString: 1 }));
    const isClosed = fromJsonSchema(
      JSON.parse('{ "properties": { "__proto__": { "type": "string" } } }')
    );
    assert.ok(isClosed({}));
    assert.ok(!isClosed(JSON.parse('{ "__proto__": 1 }')));
  });

  it('should compare by what JSON would hold', () => {
    const isOrigin = fromJsonSchema({ const: { x: 0, at: [{ y: 0 }] } });
    assert.ok(isOrigin({ at: [{ y: -0 }], x: 0, z: undefined }));
    assert.ok(!isOrigin({ at: [{ y: 0 }] }));
    const isSet = fromJsonSchema({ uniqueItems: true });
    assert.ok(isSet([1, '1', [1], ['1'], { a: 1 }, { a: '1' }, null, 'null']));
    assert.ok(
      !isSet([
        { a: 1, b: [2] },
        { b: [2], a: 1 },
      ])
    );
    const circular: unknown[] = [];
    circular.push(circular);
    assert.ok(isSet(circular));
    const hasNumber = fromJsonSchema({ contains: { type: 'number' } });
    assert.ok(hasNumber(['a', 1]));
    assert.deepStrictEqual(issues(hasNumber, []), [
      ['', 'have an item that fits'],
    ]);
    assert.ok(!fromJsonSchema({ enum: [] })(undefined));
  });

  it('should count in characters, and allow for how numbers are held', () => {
    const isOne = fromJsonSchema({ minLength: 1, maxLength: 1 });
    assert.ok(isOne('😀'));
    assert.ok(fromJsonSchema({ pattern: '^.$' })('😀'));
    const isTenths = fromJsonSchema({ multipleOf: 0.1 });
    assert.ok(isTenths(0.3));
    assert.ok(!isTenths(0.35));
    assert.ok(!fromJsonSchema({ multipleOf: 1 })(1e-20));
    assert.ok(!fromJsonSchema({ multipleOf: 1e300 })(1e-100));
    assert.ok(!fromJsonSchema({ multipleOf: 1 })(2251799813685248.5));
    assert.ok(!fromJsonSchema({ multipleOf: 0.5 })(2 ** 50 + 0.25));
    assert.ok(fromJsonSchema({ multipleOf: 0.25 })(2 ** 50 + 0.25));
    assert.ok(fromJsonSchema({ multipleOf: 0.01 })(-19.99));
    assert.ok(fromJsonSchema({ multipleOf: 10 })(1e23));
    assert.ok(fromJsonSchema({ multipleOf: 1e300 })(0));
    assert.ok(!fromJsonSchema({ multipleOf: 3 })(2 ** 53));
    assert.ok(fromJsonSchema({ multipleOf: 0.5 })(1e308));
    assert.ok(!fromJsonSchema({ type: 'number' })(Infinity));
    assert.ok(!isTenths(Infinity));
    assert.ok(!isTenths(NaN));
  });

  it('should not change with the schema', () => {
    const schema = { type: 'object', required: ['a'] };
    const isHolder = fromJsonSchema(schema);
    schema.required.push('b');
    assert.ok(isHolder({ a: 1 }));
    assert.deepStrictEqual(schemaOf(isHolder), {
      type: 'object',
      required: ['a'],
    });
  });

  it('should give its schema back, on its own and in a bigger one', () => {
    const list = {
      type: 'object',
      properties: { next: { $ref: '#' } },
    };
    const isList = fromJsonSchema({ $id: 'https://example.com/list', ...list });
    const isPair = hasInterface<{ a: unknown; b?: unknown }>('Pair', {
      a: isList as Guard,
      b: optional(isList as Guard),
    });
    assert.deepStrictEqual(schemaOf(isList), list);
    assert.deepStrictEqual(schemaOf(isPair), {
      title: 'Pair',
      type: 'object',
      properties: {
        a: { $ref: '#/$defs/schema1' },
        b: { $ref: '#/$defs/schema1' },
      },
      required: ['a'],
      $defs: {
        schema1: {
          type: 'object',
          properties: { next: { $ref: '#/$defs/schema1' } },
        },
      },
    });
    assert.deepStrictEqual(schemaOf(fromJsonSchema(true)), {});
    assert.deepStrictEqual(schemaOf(fromJsonSchema(false)), { not: {} });
    assert.ok(fromJsonSchema(true)(undefined));
    assert.ok(!fromJsonSchema(false)(undefined));
  });

  it('should give its schema in the version that is asked for', () => {
    const newer = { prefixItems: [{ type: 'string' }], items: false };
    const older = { items: [{ type: 'string' }], additionalItems: false };
    for (const schema of [newer, older]) {
      const isAlone = fromJsonSchema(schema);
      assert.ok(isAlone(['a']));
      assert.ok(!isAlone([1]));
      assert.ok(!isAlone(['a', 1]));
      assert.deepStrictEqual(schemaOf(isAlone), newer);
      assert.deepStrictEqual(schemaOf(isAlone, 'draft-07'), older);
    }

    const $defs = { a: { type: 'string' } };
    assert.deepStrictEqual(
      schemaOf(
        fromJsonSchema({
          properties: { b: { $ref: '#/$defs/a', minLength: 1 } },
          $defs,
        }),
        'draft-07'
      )['properties'],
      { b: { minLength: 1, allOf: [{ $ref: '#/$defs/a' }] } }
    );

    // One leads to a property with the name of a keyword, which stays in place.
    assert.deepStrictEqual(
      schemaOf(
        fromJsonSchema({
          properties: {
            items: true,
            list: { prefixItems: [{ $ref: '#/properties/items' }] },
          },
        }),
        'draft-07'
      )['properties'],
      { items: true, list: { items: [{ $ref: '#/properties/items' }] } }
    );
    for (const $ref of ['#/prefixItems/0', '#/prefixItems%2F0', '#/items']) {
      const isLinked = fromJsonSchema({
        prefixItems: [true, { $ref }],
        items: true,
      });
      assert.ok(isLinked([1, 1]));
      schemaOf(isLinked);
      assert.throws(() => schemaOf(isLinked, 'draft-07'), /into the items/);
    }
  });

  it('should leave what a schema says for others as it is', () => {
    const note = { $ref: '#', allOf: 42, prefixItems: [1] };
    const schema = { type: 'string', 'x-note': note, default: note };
    const isNoted = fromJsonSchema(schema);
    const isHolder = fromJsonSchema({
      ...schema,
      type: 'object',
      properties: { a: { $ref: '#' } },
    });
    for (const target of ['draft-07', 'draft-2020-12']) {
      assert.deepStrictEqual(schemaOf(isNoted, target), schema);
      const { items } = schemaOf(isArrayOf(isHolder as Guard), target);
      const at = target === 'draft-07' ? 'definitions' : '$defs';
      assert.deepStrictEqual(items, { $ref: `#/${at}/schema1` });
      const { [at]: parts } = schemaOf(isArrayOf(isHolder as Guard), target);
      const part = (parts as Record<string, JsonSchema>)['schema1'];
      assert.deepStrictEqual(part?.['x-note'], note);
      assert.deepStrictEqual(part['default'], note);
    }
  });

  it('should keep a $ref working inside a bigger schema', () => {
    for (const $ref of ['#/$defs/a', '#%2F$defs%2Fa', '#/%24defs/a']) {
      const isLinked = fromJsonSchema({ $ref, $defs: { a: { const: 1 } } });
      const schema = schemaOf(isArrayOf(isLinked as Guard));
      const isList = fromJsonSchema(schema);
      assert.ok(isList([1]), $ref);
      assert.ok(!isList([2]), $ref);
    }
  });

  it('should hold a schema to the version that it names', () => {
    const $schema = 'http://json-schema.org/draft-07/schema#';
    refuses({ $schema, prefixItems: [true] }, /draft-07/);
    refuses({ $schema, $ref: '#/definitions/a', type: 'string' }, /ignores it/);
    const $new = 'https://json-schema.org/draft/2020-12/schema';
    refuses({ $schema: $new, items: [true] }, /draft 2020-12/);
    refuses({ $schema: $new, additionalItems: true }, /draft 2020-12/);
    refuses({ prefixItems: [true], items: [true] }, /draft-07/);
    fromJsonSchema({ $schema, additionalItems: false });
  });
});
