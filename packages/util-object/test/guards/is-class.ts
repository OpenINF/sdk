// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isClass } from '../../src/guards/is-class';

describe(isClass.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [
      class {},
      class A {},
      class extends Map {},
      Object.freeze(class {}),
    ]) {
      assert.strictEqual(isClass(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      Map,
      function () {},
      () => {},
      { class() {} }.class,
      Object.defineProperty({ class() {} }.class, 'prototype', {
        value: {},
        writable: false,
      }),
      Object.freeze(function () {}),
      class {}.bind(null),
      null,
      undefined,
      'class {}',
      {},
    ]) {
      assert.strictEqual(isClass(value), false, typeof value);
    }
  });
});
