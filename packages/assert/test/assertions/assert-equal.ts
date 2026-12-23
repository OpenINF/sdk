// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { assertEqual } from '../../src/assertions/assert-equal';

describe(assertEqual.name, () => {
  it('should not throw when the values are strictly equal', () => {
    assert.doesNotThrow(() => assertEqual(1, 1));
  });

  it('should throw when the values are not strictly equal', () => {
    assert.throws(() => assertEqual(1, 2), /Expected 1 === 2/);
  });

  it('should append the provided messages', () => {
    assert.throws(() => assertEqual(1, 2, 'first', 'second'), /first second/);
  });

  it('should end the message at the comparison when no message is given', () => {
    assert.throws(() => assertEqual(1, 2), { message: 'Expected 1 === 2' });
  });

  it('should keep the second message when the first is absent', () => {
    assert.throws(() => assertEqual(1, 2, undefined, 'second'), {
      message: 'Expected 1 === 2. second',
    });
  });

  it('should throw an AssertionError for a value String cannot convert', () => {
    const bare = Object.create(null) as object;
    assert.throws(() => assertEqual<unknown>(bare, 1), {
      name: 'AssertionError',
      message: /Expected .* === 1/,
    });
  });

  it('should tell a string from the number it spells', () => {
    assert.throws(() => assertEqual<unknown>('4', 4), {
      message: "Expected '4' === 4",
    });
  });
});
