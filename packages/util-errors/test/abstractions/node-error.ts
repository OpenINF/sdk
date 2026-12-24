// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { inspect } from 'node:util';

import { NodeError } from '../../src/abstractions/node-error';
import { InvalidArgTypeError } from '../../src/exceptions/invalid-arg-type-error';
import { OutOfRangeError } from '../../src/exceptions/out-of-range-error';
import { UnhandledErrorError } from '../../src/exceptions/unhandled-error-error';

describe(NodeError.name, () => {
  it('should replace only the stack header', () => {
    function createError(): NodeError {
      return new NodeError('ERR_TEST', 'short message');
    }

    const error = createError();
    const [header, ...frames] = error.stack?.split('\n') ?? [];

    assert.strictEqual(header, 'Error [ERR_TEST]: short message');
    assert.ok(frames.some((frame) => frame.includes('createError')));
  });

  it('should keep a multiline message out of the frames', () => {
    function createError(): NodeError {
      return new NodeError('ERR_TEST', 'first line\nsecond line');
    }

    const error = createError();
    const lines = error.stack?.split('\n') ?? [];

    assert.deepStrictEqual(lines.slice(0, 2), [
      'Error [ERR_TEST]: first line',
      'second line',
    ]);
    assert.match(lines[2] ?? '', /^\s+at /);
    assert.ok(lines.slice(2).every((line) => line !== 'second line'));
  });

  it('should use one name in the stack, the name property and toString', () => {
    for (const [error, name] of [
      [new InvalidArgTypeError('a', 'string', 1), 'InvalidArgTypeError'],
      [new OutOfRangeError('a', '>= 0', -1), 'OutOfRangeError'],
      [new UnhandledErrorError('a'), 'UnhandledErrorError'],
    ] as const) {
      const header = `${name} [${error.code}]: ${error.message}`;
      assert.strictEqual(error.name, name);
      assert.strictEqual(String(error), header);
      assert.strictEqual(error.stack?.split('\n')[0], header);
    }
  });

  it('should print nothing beyond the stack and the code', () => {
    const printed = inspect(new InvalidArgTypeError('a', 'string', 1));
    assert.doesNotMatch(printed, /toString|name:/);
    assert.match(printed, /code: 'ERR_INVALID_ARG_TYPE'/);
  });

  it('should put the code in the stack of an error without a name', () => {
    for (const message of ['message', '']) {
      const error = new NodeError('ERR_TEST', message, '');
      const [header, ...frames] = error.stack?.split('\n') ?? [];
      const coded = message === '' ? ' [ERR_TEST]' : ` [ERR_TEST]: ${message}`;
      assert.strictEqual(header, coded);
      assert.match(frames[0] ?? '', /^\s+at /);
    }
  });

  it('should let the stack be replaced, and give what was set', () => {
    const error = new NodeError('ERR_TEST', '');
    assert.match(error.stack ?? '', /^Error \[ERR_TEST\]\n\s+at /);
    error.stack = 'replaced';
    assert.strictEqual(error.stack, 'replaced');
    assert.strictEqual(Object.keys(error).includes('stack'), false);

    const unread = new NodeError('ERR_TEST', '');
    unread.stack = 'replaced';
    assert.strictEqual(unread.stack, 'replaced');

    assert.match(
      structuredClone(new NodeError('ERR_TEST', 'copied')).stack ?? '',
      /^Error \[ERR_TEST\]: copied\n/
    );
  });
});
