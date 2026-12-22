// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { validateArgCount } from '../../src/validators/validate-arg-count';

describe(validateArgCount.name, () => {
  it('should not throw when argCount is within range', () => {
    assert.doesNotThrow(() => validateArgCount('foo', 1, 2, 1));
  });

  it('should throw when argCount is below minCount', () => {
    assert.throws(
      () => validateArgCount('foo', 1, 2, 0),
      /expected by the .foo. function is 1, but 0 were passed/
    );
  });

  it('should throw when argCount is above maxCount', () => {
    assert.throws(
      () => validateArgCount('foo', 1, 2, 3),
      /expected by the .foo. function is 2, but 3 were passed/
    );
  });

  it('should name argCount when argCount is not an integer', () => {
    assert.throws(() => validateArgCount('foo', 1, 2, 1.5), /[“"]argCount[”"]/);
  });
});
