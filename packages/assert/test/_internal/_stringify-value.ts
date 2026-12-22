// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { _stringifyValue } from '../../src/_internal/_stringify-value';

describe(_stringifyValue.name, () => {
  it('should tell a string from the number or bigint it spells', () => {
    assert.strictEqual(_stringifyValue('4'), "'4'");
    assert.strictEqual(_stringifyValue(4), '4');
    assert.strictEqual(_stringifyValue(4n), '4n');
  });

  it('should show an empty string and a negative zero', () => {
    assert.strictEqual(_stringifyValue(''), "''");
    assert.strictEqual(_stringifyValue(-0), '-0');
  });

  it('should keep a long string on one line', () => {
    const long = 'word\n'.repeat(100);
    assert.strictEqual(
      _stringifyValue(long),
      `'${long.replaceAll('\n', '\\n')}'`
    );
  });

  it('should show the end of a very long string', () => {
    const long = 'a'.repeat(10_001);
    assert.strictEqual(_stringifyValue(`${long}x`), `'${long}x'`);
  });

  it('should leave every other value as it was', () => {
    assert.strictEqual(_stringifyValue(null), 'null');
    assert.strictEqual(_stringifyValue(true), 'true');
    assert.strictEqual(_stringifyValue(Symbol('s')), 'Symbol(s)');
    assert.strictEqual(_stringifyValue({ a: 1 }), '{"a":1}');
  });
});
