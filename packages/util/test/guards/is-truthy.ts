// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isFalsy } from '../../src/guards/is-falsy';
import { isTruthy } from '../../src/guards/is-truthy';

describe(isTruthy.name, () => {
  it('should be the opposite of isFalsy', () => {
    const falsy = [false, 0, -0, 0n, '', null, undefined, NaN];
    const truthy = [true, 1, -1n, ' ', '0', {}, [], Symbol(), Object(false)];
    for (const value of [...falsy, ...truthy]) {
      assert.strictEqual(isTruthy(value), !isFalsy(value));
    }
    assert.ok(truthy.every(isTruthy));
  });

  it('should leave out what is falsy from the type', () => {
    const names: string[] = ['ada', '', null, undefined].filter(isTruthy);
    assert.deepStrictEqual(names, ['ada']);
  });
});
