// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import vm from 'node:vm';

import { and, isNonNullish, isUndefined, or } from '@openinf/util-core';
import { isPositive, isSafeInteger } from '@openinf/util-number';
import { isNonEmptyString } from '@openinf/util-string';

import { contract } from '../src/index';

const refund = contract('refund', {
  amount: and(isSafeInteger, isPositive),
  'customer.email': isNonEmptyString,
});

describe(contract.name, () => {
  it('states its rules as sentences built from the guards', () => {
    assert.deepStrictEqual(refund.describe(), [
      'refund.amount must be a safe integer and be a positive number',
      'refund.customer.email must be a non-empty string',
    ]);
  });

  it('accepts a value that keeps every rule', () => {
    const result = refund.check({ amount: 120, customer: { email: 'a@b.c' } });
    assert.deepStrictEqual(result, { ok: true, violations: [] });
  });

  it('reports every rule a value breaks, in rule order', () => {
    const result = refund.check({ amount: 0, customer: {} });
    assert.equal(result.ok, false);
    assert.deepStrictEqual(
      result.violations.map(({ path, received, message }) => ({
        path,
        received,
        message,
      })),
      [
        {
          path: 'amount',
          received: 0,
          message:
            'refund.amount must be a safe integer and be a positive number',
        },
        {
          path: 'customer.email',
          received: undefined,
          message: 'refund.customer.email must be a non-empty string',
        },
      ]
    );
  });

  it('treats a missing object as missing properties', () => {
    for (const value of [undefined, null, 42, 'refund']) {
      assert.equal(refund.check(value).violations.length, 2);
    }
  });

  it('throws a coded error naming the property and the rule', () => {
    assert.throws(
      () => refund.assert({ amount: 1.5, customer: { email: 'a@b.c' } }),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.equal(
          (error as { code?: unknown }).code,
          'ERR_INVALID_PROPERTY_VALUE'
        );
        assert.match(error.message, /amount/);
        assert.match(error.message, /refund/);
        assert.match(
          error.message,
          /must be a safe integer and be a positive number/
        );
        return true;
      }
    );
  });

  it('does not throw for a value that keeps every rule', () => {
    assert.doesNotThrow(() =>
      refund.assert({ amount: 1, customer: { email: 'a@b.c' } })
    );
  });

  it('never runs a getter on the checked value', () => {
    let ran = false;
    const value = {
      get amount() {
        ran = true;
        return 10;
      },
      customer: { email: 'a@b.c' },
    };
    const result = refund.check(value);
    assert.equal(ran, false);
    assert.deepStrictEqual(
      result.violations.map(({ message }) => message),
      ['refund.amount must be a data property, not a getter or setter']
    );
  });

  it('counts a property behind a throwing proxy trap as unreadable', () => {
    const hostile = new Proxy(
      {},
      {
        getOwnPropertyDescriptor() {
          throw new Error('trap');
        },
      }
    );
    const result = refund.check(hostile);
    assert.deepStrictEqual(
      result.violations.map(({ message }) => message),
      [
        'refund.amount must be readable',
        'refund.customer.email must be readable',
      ]
    );
  });

  it('checks objects made in another realm', () => {
    const foreign: unknown = vm.runInNewContext(
      '({ amount: 5, customer: { email: "a@b.c" } })'
    );
    assert.equal(refund.check(foreign).ok, true);
  });

  it('counts a validator that throws as a broken rule', () => {
    const throwing = Object.assign(
      (): boolean => {
        throw new Error('boom');
      },
      { expectation: 'be checkable' }
    );
    const c = contract('thing', { x: throwing });
    assert.deepStrictEqual(
      c.check({ x: 1 }).violations.map(({ message }) => message),
      ['thing.x must be checkable']
    );
  });

  it('lets a rule accept a missing value', () => {
    const c = contract('note', { body: or(isUndefined, isNonEmptyString) });
    assert.equal(c.check({}).ok, true);
    assert.equal(c.check({ body: '' }).ok, false);
  });

  it('still reports a broken rule whose wording throws', () => {
    const rule = Object.assign((value: unknown) => value === 1, {
      expectation: (): string => {
        throw new Error('no words');
      },
    });
    const c = contract('thing', { a: isNonEmptyString, b: rule });
    assert.deepStrictEqual(
      c.check({ a: '', b: 2 }).violations.map(({ message }) => message),
      ['thing.a must be a non-empty string', 'thing.b must be valid']
    );
  });

  it('keeps the order of rules given as entries', () => {
    const c = contract('bucket', [
      ['2', isNonEmptyString],
      ['1', isNonEmptyString],
    ]);
    assert.deepStrictEqual(c.describe(), [
      'bucket.2 must be a non-empty string',
      'bucket.1 must be a non-empty string',
    ]);
    assert.throws(() => c.assert({}), /.2. property/);
  });

  it('describes a rejected object by type without running its getters', () => {
    let ran = false;
    const value = {
      get [Symbol.for('nodejs.util.inspect.custom')]() {
        ran = true;
        throw new Error('getter');
      },
    };
    const c = contract('box', { item: isNonEmptyString });
    assert.throws(
      () => c.assert({ item: value }),
      (error: unknown) => {
        assert.equal(
          (error as { code?: unknown }).code,
          'ERR_INVALID_PROPERTY_VALUE'
        );
        assert.match((error as Error).message, /Received type .object./);
        assert.ok(!(error as Error).message.includes('undefined'));
        return true;
      }
    );
    assert.equal(ran, false);
  });

  it('uses "be valid" for a validator without an expectation', () => {
    const c = contract('thing', { x: (value: unknown) => value === 1 });
    assert.deepStrictEqual(c.describe(), ['thing.x must be valid']);
  });

  it('rejects a missing name or a rule that is not a function', () => {
    assert.throws(() => contract('', { x: isNonNullish }), TypeError);
    assert.throws(
      () => contract('thing', { x: 'nope' as unknown as typeof isNonNullish }),
      TypeError
    );
  });

  it('is frozen', () => {
    assert.ok(Object.isFrozen(refund));
    assert.ok(Object.isFrozen(refund.rules));
  });

  describe('Standard Schema', () => {
    it('declares version 1 and the openinf vendor', () => {
      assert.equal(refund['~standard'].version, 1);
      assert.equal(refund['~standard'].vendor, 'openinf');
    });

    it('returns the value when every rule holds', () => {
      const value = { amount: 3, customer: { email: 'a@b.c' } };
      assert.deepStrictEqual(refund['~standard'].validate(value), { value });
    });

    it('returns one issue per broken rule, with its path', () => {
      assert.deepStrictEqual(
        refund['~standard'].validate({ amount: -1, customer: { email: 'x' } }),
        {
          issues: [
            {
              message:
                'refund.amount must be a safe integer and be a positive number',
              path: ['amount'],
            },
          ],
        }
      );
    });
  });
});
