// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  _issuesOf,
  and,
  hasInterface,
  isAny,
  isArrayOf,
  isDefined,
  isNull,
  isNumber,
  isObjectLike,
  isOneOf,
  isRecordOf,
  isString,
  isSymbol,
  isTupleOf,
  isUndefined,
  not,
  optional,
  or,
  toStandardSchema,
  withDescription,
  type Guard,
  type GuardedType,
  type JsonSchema,
  type Validator,
} from '../../src';

interface User {
  name: string;
  tags: string[];
  scores: Record<string, number>;
  at?: [number, number] | undefined;
}
const isUser = hasInterface<User>('User', {
  name: isString,
  tags: isArrayOf(isString),
  scores: isRecordOf(isNumber),
  at: optional(isTupleOf(isNumber, isNumber)),
});
const ada = { name: 'Ada', tags: ['a'], scores: { x: 1 }, at: undefined };

function issues(guard: Guard, value: unknown): [string, string][] {
  const result = toStandardSchema(guard)['~standard'].validate(value);
  return (result.issues ?? []).map(({ message, path }) => [
    path.map(String).join('.'),
    message.replace('Expected value to ', ''),
  ]);
}

describe(toStandardSchema.name, () => {
  it('should hand back a value that passes, as it is', () => {
    const schema = toStandardSchema(isUser)['~standard'];
    assert.strictEqual(schema.version, 1);
    assert.strictEqual(schema.vendor, 'openinf');
    const result = schema.validate(ada);
    assert.ok(result.issues === undefined);
    const user: User = result.value;
    assert.strictEqual(user, ada);
    const same: GuardedType<typeof isUser> = result.value;
    assert.strictEqual(same.name, 'Ada');
  });

  it('should say what is wrong and where, every part of it', () => {
    const value = {
      name: 1,
      tags: ['a', 2, null],
      scores: { x: 'y' },
      at: [1, ''],
    };
    assert.deepStrictEqual(issues(isUser, value), [
      ['name', 'be a string'],
      ['tags.1', 'be a string'],
      ['tags.2', 'be a string'],
      ['scores.x', 'be a number'],
      ['at.1', 'be a number'],
    ]);
  });

  it('should report what cannot be taken apart as a whole', () => {
    assert.deepStrictEqual(issues(isUser, null), [['', "implement 'User'"]]);
    assert.deepStrictEqual(issues(isString, 1), [['', 'be a string']]);
    assert.deepStrictEqual(issues(or(isString, isNumber), null), [
      ['', 'be a string or be a number'],
    ]);
    assert.match(issues(isTupleOf(isString), [])[0]?.[1] ?? '', /Array of 1/);
    assert.match(issues(isArrayOf(isString), 'a')[0]?.[1] ?? '', /an Array/);
    assert.match(
      issues(isRecordOf(isString), [])[0]?.[1] ?? '',
      /plain object/
    );
  });

  it('should ask for a missing property, also one that may be undefined', () => {
    const isHolder = hasInterface('Holder', {
      name: isString,
      value: or(isString, isUndefined),
    });
    assert.deepStrictEqual(issues(isHolder, {}), [
      ['name', 'be a string'],
      ['value', 'be present'],
    ]);
  });

  it('should not ask for a property that may be left out', () => {
    assert.deepStrictEqual(issues(isUser, { tags: [], scores: {} }), [
      ['name', 'be a string'],
    ]);

    // The type that a library gives its own callers, such as those of a tRPC
    // procedure, lets them leave it out as well.
    const schema = toStandardSchema(isUser)['~standard'];
    const input: NonNullable<(typeof schema)['types']>['input'] = {
      name: 'Ada',
      tags: [],
      scores: {},
    };
    assert.strictEqual(schema.validate(input).issues, undefined);
  });

  it('should report on a value that contains itself', () => {
    interface Node {
      name: string;
      next?: Node | undefined;
      last?: Node | undefined;
    }
    const isNode: Guard<Node> = hasInterface<Node>('Node', () => ({
      name: isString,
      next: optional(isNode),
      last: optional(isNode),
    }));
    const node: Record<string, unknown> = { name: 1 };
    node['next'] = node;
    node['last'] = node;
    assert.deepStrictEqual(issues(isNode, node), [
      ['name', 'be a string'],
      ['next', "implement 'Node'"],
      ['last', "implement 'Node'"],
    ]);
    const shared = { name: 2, next: undefined, last: undefined };
    assert.deepStrictEqual(issues(isArrayOf(isNode), [shared, shared]), [
      ['0.name', 'be a string'],
      ['1.name', 'be a string'],
    ]);
  });

  it('should report more issues than a call can take arguments', () => {
    const guard = isTupleOf(isArrayOf(isString));
    const value = [new Array(200_000).fill(1)];
    assert.strictEqual(issues(guard, value).length, 200_000);
  });

  it('should read an array by index, whatever its iterator says', () => {
    const value = Object.assign([1], {
      *[Symbol.iterator]() {
        yield 'ok';
      },
    });
    assert.deepStrictEqual(issues(isArrayOf(isString), value), [
      ['0', 'be a string'],
    ]);
  });

  it('should take a check that does not narrow', () => {
    const isShort: Validator = (value) => String(value).length < 3;
    const schema = toStandardSchema(isShort)['~standard'];
    const value: unknown = schema.validate('ab');
    assert.deepStrictEqual(value, { value: 'ab' });
  });

  it('should report each guard that a value fails', () => {
    const isShort: Guard = (value): value is unknown =>
      String(value).length < 3;
    isShort.expectation = 'be short';
    const guard = and(isString, isShort);
    assert.deepStrictEqual(issues(guard, 1234), [
      ['', 'be a string'],
      ['', 'be short'],
    ]);
    assert.deepStrictEqual(issues(guard, 'abcd'), [['', 'be short']]);
  });

  it('should check no more parts than the caller asks for', () => {
    let asked = 0;
    const isCounted: Validator = () => {
      asked += 1;
      return false;
    };
    const wrong = Array.from({ length: 1000 }, () => 1);
    const found = _issuesOf(isArrayOf(isCounted as Guard), wrong);
    for (const key of [0, 1, 2]) {
      assert.deepStrictEqual(found.next().value?.path, [key]);
    }
    assert.equal(asked, 3);
  });
});

describe('the JSON Schema of a guard', () => {
  const versions: Record<string, string> = {
    'draft-2020-12': 'https://json-schema.org/draft/2020-12/schema',
    'draft-07': 'http://json-schema.org/draft-07/schema#',
  };
  function jsonSchema(guard: Validator, target = 'draft-2020-12'): object {
    const { $schema, ...rest } = toStandardSchema(guard)[
      '~standard'
    ].jsonSchema.input({ target });
    assert.strictEqual($schema, versions[target]);
    return rest;
  }

  it('should describe every part of a value', () => {
    assert.deepStrictEqual(jsonSchema(isUser), {
      title: 'User',
      type: 'object',
      properties: {
        name: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
        scores: { type: 'object', additionalProperties: { type: 'number' } },
        at: {
          type: 'array',
          prefixItems: [{ type: 'number' }, { type: 'number' }],
          minItems: 2,
          maxItems: 2,
        },
      },
      required: ['name', 'tags', 'scores'],
    });
  });

  it('should be the same for what goes in and what comes out', () => {
    const { input, output } = toStandardSchema(isUser)['~standard'].jsonSchema;
    const options = { target: 'draft-07' };
    assert.deepStrictEqual(input(options), output(options));
  });

  it('should follow the version that is asked for', () => {
    const isPair = isTupleOf(isString, isNumber);
    const items = [{ type: 'string' }, { type: 'number' }];
    const length = { minItems: 2, maxItems: 2 };
    assert.deepStrictEqual(jsonSchema(isPair), {
      type: 'array',
      prefixItems: items,
      ...length,
    });
    assert.deepStrictEqual(jsonSchema(isPair, 'draft-07'), {
      type: 'array',
      items,
      ...length,
    });
    assert.throws(() => jsonSchema(isPair, 'openapi-3.0'), {
      name: 'RangeError',
      message:
        "Expected JSON Schema version to be one of 'draft-2020-12', 'draft-07', but got 'openapi-3.0'",
    });
  });

  it('should point back at a guard that contains itself', () => {
    interface Tree {
      name: string;
      left?: Tree | undefined;
    }
    const isTree: Guard<Tree> = hasInterface<Tree>('Tree', () => ({
      name: isString,
      left: optional(withDescription(isTree, 'What comes before')),
    }));
    const tree = (reference: object): object => ({
      title: 'Tree',
      type: 'object',
      properties: { name: { type: 'string' }, left: reference },
      required: ['name'],
    });
    const description = 'What comes before';

    assert.deepStrictEqual(
      jsonSchema(isTree),
      tree({ $ref: '#', description })
    );
    assert.deepStrictEqual(jsonSchema(isArrayOf(isTree)), {
      type: 'array',
      items: { $ref: '#/$defs/schema1' },
      $defs: { schema1: tree({ $ref: '#/$defs/schema1', description }) },
    });
    // There, what stands beside a `$ref` is ignored.
    assert.deepStrictEqual(jsonSchema(isArrayOf(isTree), 'draft-07'), {
      type: 'array',
      items: { $ref: '#/definitions/schema1' },
      definitions: {
        schema1: tree({
          allOf: [{ $ref: '#/definitions/schema1' }],
          description,
        }),
      },
    });
  });

  it('should have its type at the top, where a guard contains itself too', () => {
    const isNode: Guard<object> = hasInterface('Node', () => ({
      next: optional(isNode),
    }));
    for (const [target, at] of [
      ['draft-2020-12', '$defs'],
      ['draft-07', 'definitions'],
    ] as const) {
      const node = {
        title: 'Node',
        type: 'object',
        properties: { next: { $ref: `#/${at}/schema1` } },
      };
      const definitions = { [at]: { schema1: node } };
      assert.deepStrictEqual(
        jsonSchema(withDescription(isNode, 'The first'), target),
        { ...node, description: 'The first', ...definitions }
      );
      assert.deepStrictEqual(jsonSchema(optional(isNode), target), {
        ...node,
        ...definitions,
      });

      const isSmall: Validator = (value) => isNode(value);
      const properties = { name: { type: 'string' } };
      isSmall.jsonSchema = (of) => ({ ...of(isNode), properties });
      const $ref = `#/${at}/schema1`;
      assert.deepStrictEqual(jsonSchema(isSmall, target), {
        type: 'object',
        ...(target === 'draft-07' ? { allOf: [{ $ref }] } : { $ref }),
        properties,
        ...definitions,
      });
    }
  });

  it('should merge what a value has to satisfy at once, where it can', () => {
    const atMost = (maximum: number): Validator =>
      Object.assign((value: unknown) => Number(value) <= maximum, {
        jsonSchema: { type: 'integer', maximum },
      });
    assert.deepStrictEqual(jsonSchema(and(isNumber, atMost(5))), {
      type: 'integer',
      maximum: 5,
    });
    assert.deepStrictEqual(jsonSchema(and(atMost(5), isNumber)), {
      type: 'integer',
      maximum: 5,
    });
    assert.deepStrictEqual(jsonSchema(and(atMost(5), atMost(6))), {
      type: 'integer',
      allOf: [
        { type: 'integer', maximum: 5 },
        { type: 'integer', maximum: 6 },
      ],
    });
    const named = {
      title: 'Named',
      type: 'object',
      properties: { name: { type: 'string' } },
      required: ['name'],
    };
    assert.deepStrictEqual(
      jsonSchema(
        and(hasInterface('Named', { name: isString }), isRecordOf(isString))
      ),
      {
        type: 'object',
        allOf: [
          named,
          { type: 'object', additionalProperties: { type: 'string' } },
        ],
      }
    );
  });

  it('should make one schema for an object or an array out of several', () => {
    const isTexts: Validator = Object.assign(
      (value: unknown) => Array.isArray(value) && value.length > 0,
      { jsonSchema: { type: 'array', minItems: 1 } }
    );
    assert.deepStrictEqual(jsonSchema(and(isTexts, isArrayOf(isString))), {
      type: 'array',
      minItems: 1,
      items: { type: 'string' },
    });

    const isA = hasInterface<{ id: string; a: number }>('A', {
      id: withDescription(isString, 'An id'),
      a: isNumber,
    });
    const isB = hasInterface<{ id: string; b?: number | undefined }>('B', {
      id: withDescription(isString, 'As in the URL'),
      b: optional(isNumber),
    });
    assert.deepStrictEqual(jsonSchema(and(isA, isB)), {
      title: 'A & B',
      type: 'object',
      properties: {
        id: { type: 'string', description: 'An id; As in the URL' },
        a: { type: 'number' },
        b: { type: 'number' },
      },
      required: ['id', 'a'],
    });

    const entry = and(isTupleOf(isString), isArrayOf(isString));
    for (const target of ['draft-07', 'draft-2020-12']) {
      assert.ok('allOf' in jsonSchema(entry, target), target);
    }
  });

  it('should keep everything that a value has to satisfy', () => {
    const own = (schema: JsonSchema): Validator =>
      Object.assign(() => true, { jsonSchema: () => schema });
    const patterns = ['number', 'integer'].map((pattern) => ({ pattern }));
    assert.deepStrictEqual(jsonSchema(and(...patterns.map(own))), {
      allOf: patterns,
    });
    const both = { allOf: [{ type: 'string' }], anyOf: [{ enum: ['a'] }] };
    assert.deepStrictEqual(jsonSchema(own(both)), both);

    const isNode: Validator = hasInterface('Node', () => ({
      next: optional(isNamedNode),
    }));
    const isNamedNode: Guard = (value): value is unknown => isNode(value);
    const required = [{ required: ['name'] }];
    isNamedNode.jsonSchema = (of) => ({ ...of(isNode), allOf: required });
    assert.deepStrictEqual(jsonSchema(isNode, 'draft-07'), {
      title: 'Node',
      type: 'object',
      properties: { next: { allOf: [...required, { $ref: '#' }] } },
    });
  });

  it('should say at the top that it is for an object', () => {
    const isEmpty = hasInterface('Empty', {});
    for (const guard of [isDefined, isObjectLike, isAny]) {
      for (const target of Object.keys(versions)) {
        for (const both of [and(isEmpty, guard), and(guard, isEmpty)]) {
          const { type } = jsonSchema(both, target) as JsonSchema;
          assert.strictEqual(type, 'object');
        }
      }
    }
  });

  it('should find the parts of one that refers to itself', () => {
    const isTree: Guard = (value): value is unknown => isString(value);
    isTree.jsonSchema = {
      $defs: { name: { type: 'string', $anchor: 'nickname' } },
      properties: {
        name: { $ref: '#/$defs/name' },
        child: { $ref: '#' },
        nickname: { $ref: '#nickname' },
      },
    };
    assert.deepStrictEqual(jsonSchema(isTree), isTree.jsonSchema);
    assert.deepStrictEqual(jsonSchema(isTupleOf(isTree, isTree)), {
      type: 'array',
      prefixItems: [{ $ref: '#/$defs/schema1' }, { $ref: '#/$defs/schema1' }],
      minItems: 2,
      maxItems: 2,
      $defs: {
        schema1: {
          $defs: { name: { type: 'string', $anchor: 'schema1-nickname' } },
          properties: {
            name: { $ref: '#/$defs/schema1/$defs/name' },
            child: { $ref: '#/$defs/schema1' },
            nickname: { $ref: '#schema1-nickname' },
          },
        },
      },
    });
  });

  it('should leave data as it is, even if it looks like a schema', () => {
    const isLink: Guard = (value): value is unknown => isString(value);
    isLink.jsonSchema = {
      // `const` is a name here, not a keyword.
      $defs: { const: { enum: [{ $ref: '#' }] } },
      anyOf: [{ const: { $ref: '#' } }, { $ref: '#/$defs/const' }],
    };
    assert.deepStrictEqual(jsonSchema(isArrayOf(isLink)), {
      type: 'array',
      items: { $ref: '#/$defs/schema1' },
      $defs: {
        schema1: {
          $defs: { const: { enum: [{ $ref: '#' }] } },
          anyOf: [
            { const: { $ref: '#' } },
            { $ref: '#/$defs/schema1/$defs/const' },
          ],
        },
      },
    });
  });

  it('should leave out what JSON cannot hold', () => {
    assert.deepStrictEqual(jsonSchema(or(isString, isUndefined)), {
      type: 'string',
    });
    assert.deepStrictEqual(jsonSchema(isOneOf('a', undefined, 'b', 'a')), {
      type: 'string',
      enum: ['a', 'b'],
    });
    assert.deepStrictEqual(jsonSchema(isOneOf(1, 'a')), { enum: [1, 'a'] });
    assert.deepStrictEqual(jsonSchema(isOneOf(undefined)), { not: {} });
    assert.deepStrictEqual(jsonSchema(or(isUndefined)), { not: {} });
    assert.deepStrictEqual(jsonSchema(or(isString, isNull)), {
      anyOf: [{ type: 'string' }, { type: 'null' }],
    });
  });

  it('should say which guard has none', () => {
    const isEvent = hasInterface('Event', {
      by: hasInterface('By', { id: isSymbol }),
    });
    assert.throws(() => jsonSchema(isEvent), {
      name: 'TypeError',
      message:
        "Expected guard of 'by.id' to have a jsonSchema, but the one for a value to be a symbol has none",
    });
    for (const guard of [not(isString), isOneOf(1n), isOneOf(NaN)]) {
      assert.throws(() => jsonSchema(guard), TypeError);
    }
    const key = Symbol('key');
    assert.throws(() => jsonSchema(hasInterface('A', { [key]: isString })), {
      name: 'TypeError',
      message: "Expected key of 'Symbol(key)' to be a string, as in JSON",
    });
    const isLoop: Guard = hasInterface('Loop', () => ({ [key]: isLoop }));
    assert.throws(() => jsonSchema(isLoop), TypeError);
  });

  it('should take the one that a guard of your own has', () => {
    const isDays = (value: unknown): value is number =>
      isNumber(value) && value >= 1 && value <= 7;
    isDays.jsonSchema = { type: 'number', minimum: 1, maximum: 7 };

    assert.deepStrictEqual(jsonSchema(isDays), isDays.jsonSchema);
  });

  it('should be free to change', () => {
    const shared = { type: 'string', examples: ['Oslo'] };
    const isCity = (value: unknown): value is string => isString(value);
    isCity.jsonSchema = () => shared;
    const isTrip = isTupleOf(isCity, isCity);

    const schema = toStandardSchema(isTrip)['~standard'].jsonSchema;
    const { items } = schema.input({ target: 'draft-07' }) as {
      items: [typeof shared, typeof shared];
    };
    items[0].examples.push('Rome');
    assert.deepStrictEqual(items[1], shared);
    assert.deepStrictEqual(shared.examples, ['Oslo']);
  });

  it('should have the description', () => {
    const isCity = withDescription(isString, 'The city, in English');
    assert.strictEqual(isCity('Oslo'), true);
    assert.strictEqual(isCity(1), false);
    assert.deepStrictEqual(issues(isCity, 1), [['', 'be a string']]);
    assert.deepStrictEqual(jsonSchema(isCity), {
      type: 'string',
      description: 'The city, in English',
    });

    interface Query {
      city?: string | undefined;
    }
    const isQuery: Guard<Query> = hasInterface<Query>('Query', {
      city: withDescription(optional(isString), 'The city, in English'),
    });
    assert.strictEqual(isQuery({}), true);
    assert.deepStrictEqual(jsonSchema(isQuery), {
      title: 'Query',
      type: 'object',
      properties: { city: jsonSchema(isCity) },
    });
  });
});
