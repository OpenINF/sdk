// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isFormData } from '../../src/guards/is-form-data';

describe(isFormData.name, () => {
  it('should accept every value that qualifies', () => {
    for (const value of [new FormData()]) {
      assert.strictEqual(isFormData(value), true, String(value));
    }
  });

  it('should refuse anything else', () => {
    for (const value of [
      Object.create(FormData.prototype),
      { [Symbol.toStringTag]: 'FormData' },
      FormData.prototype,
      null,
      undefined,
      'a',
      [],
    ]) {
      assert.strictEqual(isFormData(value), false, typeof value);
    }
  });
});
