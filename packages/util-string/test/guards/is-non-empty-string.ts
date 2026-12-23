// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isNonEmptyString } from '../../src/guards/is-non-empty-string';

function checkNonEmptyStringTypes(value: string): void {
  // The empty string is still possible, so `value` is still a string.
  if (!isNonEmptyString(value)) void value.length;
}
void checkNonEmptyStringTypes;

describe(isNonEmptyString.name, () => {
  it('should detect a non-empty string', () => {
    assert.strictEqual(isNonEmptyString('foo'), true);
  });

  it('should reject an empty string', () => {
    assert.strictEqual(isNonEmptyString(''), false);
  });

  it('should reject non-string values', () => {
    assert.strictEqual(isNonEmptyString(0), false);
    assert.strictEqual(isNonEmptyString(null), false);
  });
});
