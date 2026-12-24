// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { runInNewContext } from 'node:vm';

import { getMessage } from '../../src/helpers/get-message';

describe(getMessage.name, () => {
  it('should return a generic message when no operator is given', () => {
    assert.strictEqual(getMessage({}), 'Assertion failed');
  });

  it('should include the inspected actual, operator, and expected values', () => {
    assert.strictEqual(
      getMessage({ actual: 1, expected: 2, operator: '===' }),
      'Expected 1 === 2'
    );
  });

  it('should inspect string values with quotes', () => {
    assert.strictEqual(
      getMessage({ actual: 'a', expected: 'b', operator: '===' }),
      "Expected 'a' === 'b'"
    );
  });

  it('should show a difference a few levels down', () => {
    const nested = (leaf: number): unknown => ({
      a: { b: { c: { d: leaf } } },
    });
    const message = getMessage({
      actual: nested(1),
      expected: nested(2),
      operator: '===',
    });
    assert.match(message, /d: 1/);
    assert.match(message, /d: 2/);
  });

  it('should describe values, but not huge ones, without a host', () => {
    const exports: Partial<{ getMessage: typeof getMessage }> = {};
    const file = require.resolve('../../src/helpers/get-message');
    const evaluate = runInNewContext(
      `(function (exports, require) {${readFileSync(file, 'utf8')}\n})`
    ) as (exports: object, require: () => object) => void;
    evaluate(exports, () => ({ _hostModule: () => undefined }));
    const compare = (actual: unknown): string | undefined =>
      exports.getMessage?.({ actual, expected: undefined, operator: '===' });

    assert.strictEqual(
      compare({ a: ['b'] }),
      'Expected {"a":["b"]} === undefined'
    );

    let graph = {};
    for (let depth = 0; depth < 40; depth += 1) graph = { a: graph, b: graph };
    assert.strictEqual(compare(graph), 'Expected object === undefined');
  });
});
