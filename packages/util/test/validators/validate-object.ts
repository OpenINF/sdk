// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { validateObject } from '../../src/validators/validate-object';

const strict = { nullable: false, allowArray: false, allowFunction: false };

describe(validateObject.name, () => {
  it('should not throw for a plain object', () => {
    assert.doesNotThrow(() => validateObject({}, 'argName', strict));
  });

  it('should throw for null unless nullable is true', () => {
    assert.throws(() => validateObject(null, 'argName', strict));
    assert.doesNotThrow(() =>
      validateObject(null, 'argName', { ...strict, nullable: true })
    );
  });

  it('should throw for arrays unless allowArray is true', () => {
    assert.throws(() => validateObject([], 'argName', strict));
    assert.doesNotThrow(() =>
      validateObject([], 'argName', { ...strict, allowArray: true })
    );
  });

  it('should throw for functions unless allowFunction is true', () => {
    assert.throws(() => validateObject(() => {}, 'argName', strict));
    assert.doesNotThrow(() =>
      validateObject(() => {}, 'argName', { ...strict, allowFunction: true })
    );
  });

  it('should refuse every borderline value when given no descriptor', () => {
    const value: unknown = { a: 1 };
    validateObject(value, 'argName');
    // Narrowed to an object, with `null` left out.
    const narrowed: object = value;
    assert.ok(narrowed);
    for (const refused of [null, [], () => {}]) {
      assert.throws(() => validateObject(refused, 'argName'));
      assert.throws(() => validateObject(refused, 'argName', {}));
    }
    assert.doesNotThrow(() =>
      validateObject([], 'argName', { allowArray: true })
    );
  });

  it('should keep null in the type when the descriptor may allow it', () => {
    const value: unknown = null;
    validateObject(value, 'argName', { nullable: true });
    // @ts-expect-error `null` was accepted, so it is still possible.
    const narrowed: object = value;
    assert.strictEqual(narrowed, null);

    const options: { nullable?: boolean } = { nullable: true };
    const other: unknown = null;
    validateObject(other, 'argName', options);
    // @ts-expect-error Whether `null` is accepted is not known here.
    const unsure: object = other;
    assert.strictEqual(unsure, null);

    const accept = (
      input: unknown,
      either: { nullable: true } | { allowArray: true }
    ): void => {
      validateObject(input, 'argName', either);
      // @ts-expect-error One of the two accepts `null`.
      const maybe: object = input;
      assert.strictEqual(maybe, null);
    };
    accept(null, { nullable: true });
  });
});
