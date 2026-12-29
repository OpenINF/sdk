// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  _issuesOf,
  and,
  hasInterface,
  isArrayOf,
  isNumber,
  isRecordOf,
  isString,
  isTupleOf,
  isUndefined,
  optional,
  or,
  toStandardSchema,
  type Guard,
  type GuardedType,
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
