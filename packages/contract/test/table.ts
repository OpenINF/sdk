// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isNonEmptyString } from '@openinf/util-string';

import { defaultRuleVocabulary, fromTable } from '../src/index';

const table = [
  '| Value | Rule |',
  '| --- | --- |',
  '| `refund.amount` | safe integer, positive, at most 5000 |',
  '| `refund.reason` | one of: duplicate, fraud, requested |',
  '| `refund.approvedBy` | non-empty string |',
  '| `refund.note` | optional, non-empty string |',
].join('\n');

describe(fromTable.name, () => {
  const refund = fromTable('refund', table);

  it('compiles each row into a rule and words it back', () => {
    assert.deepStrictEqual(refund.describe(), [
      'refund.amount must be a safe integer and be a positive number and be at most 5000',
      "refund.reason must be one of 'duplicate', 'fraud', 'requested'",
      'refund.approvedBy must be a non-empty string',
      'refund.note must be missing or be a non-empty string',
    ]);
  });

  it('accepts a value that keeps every row', () => {
    assert.equal(
      refund.check({ amount: 120, reason: 'fraud', approvedBy: 'dana' }).ok,
      true
    );
  });

  it('reports each row a value breaks', () => {
    const result = refund.check({
      amount: 9000,
      reason: 'because',
      approvedBy: '',
      note: '',
    });
    assert.deepStrictEqual(
      result.violations.map(({ path }) => path),
      ['amount', 'reason', 'approvedBy', 'note']
    );
  });

  it('accepts headers in any case and values without the name or backticks', () => {
    const c = fromTable(
      'user',
      ['| VALUE | rule |', '|---|---|', '| email | email address |'].join('\n')
    );
    assert.deepStrictEqual(c.describe(), [
      'user.email must be an email address',
    ]);
  });

  it('understands at least', () => {
    const c = fromTable(
      'order',
      ['| Value | Rule |', '|---|---|', '| qty | integer, at least 1 |'].join(
        '\n'
      )
    );
    assert.equal(c.check({ qty: 1 }).ok, true);
    assert.equal(c.check({ qty: 0 }).ok, false);
    assert.equal(c.check({ qty: '5' }).ok, false);
  });

  it('takes a custom vocabulary', () => {
    const c = fromTable(
      'ticket',
      ['| Value | Rule |', '|---|---|', '| id | ticket id |'].join('\n'),
      { ...defaultRuleVocabulary, 'ticket id': isNonEmptyString }
    );
    assert.equal(c.check({ id: 'T-1' }).ok, true);
  });

  it('matches vocabulary words in any case', () => {
    const c = fromTable(
      'ticket',
      ['| Value | Rule |', '|---|---|', '| id | ticket ID |'].join('\n'),
      { 'Ticket ID': isNonEmptyString }
    );
    assert.equal(c.check({ id: 'T-1' }).ok, true);
  });

  it('rejects vocabulary words that differ only in case', () => {
    assert.throws(
      () =>
        fromTable('t', '| Value | Rule |\n|---|---|\n| x | a |', {
          a: isNonEmptyString,
          A: isNonEmptyString,
        }),
      SyntaxError
    );
  });

  it('refuses a name prefix in the wrong case', () => {
    assert.throws(
      () =>
        fromTable(
          'refund',
          '| Value | Rule |\n|---|---|\n| `Refund.note` | optional, non-empty string |'
        ),
      { name: 'SyntaxError', message: /starts with 'Refund\.', not 'refund\.'/ }
    );
  });

  for (const word of [
    'optional',
    'one of: a',
    'at most 3',
    'at least 1',
    'a, b',
    ' ',
  ]) {
    it(`refuses the vocabulary word '${word}'`, () => {
      assert.throws(
        () =>
          fromTable('t', '| Value | Rule |\n|---|---|\n| x | string |', {
            ...defaultRuleVocabulary,
            [word]: isNonEmptyString,
          }),
        SyntaxError
      );
    });
  }

  it('reads an escaped pipe as a pipe', () => {
    const c = fromTable(
      'flag',
      [
        '| Value | Rule |',
        '|---|---|',
        '| `flag.a\\|b` | one of: on\\|off, auto |',
      ].join('\n')
    );
    assert.equal(c.check({ 'a|b': 'on|off' }).ok, true);
    assert.equal(c.check({ 'a|b': 'on' }).ok, false);
    assert.deepStrictEqual(c.describe(), [
      "flag.a|b must be one of 'on|off', 'auto'",
    ]);
  });

  it('keeps row order for numeric names', () => {
    const c = fromTable(
      'bucket',
      [
        '| Value | Rule |',
        '|---|---|',
        '| bucket.2 | string |',
        '| bucket.1 | string |',
      ].join('\n')
    );
    assert.deepStrictEqual(
      c.rules.map(({ path }) => path),
      ['2', '1']
    );
  });

  it('treats a __proto__ row as an ordinary rule', () => {
    const c = fromTable(
      'odd',
      ['| Value | Rule |', '|---|---|', '| __proto__ | string |'].join('\n')
    );
    assert.deepStrictEqual(c.describe(), [
      'odd.__proto__ must be a String primitive',
    ]);
  });

  for (const [what, md] of [
    ['an unknown word', '| Value | Rule |\n|---|---|\n| x | sparkly |'],
    ['a missing Rule column', '| Value | Note |\n|---|---|\n| x | string |'],
    ['an empty rule', '| Value | Rule |\n|---|---|\n| x | , |'],
    [
      'at most without a number',
      '| Value | Rule |\n|---|---|\n| x | at most lots |',
    ],
    ['one of without choices', '| Value | Rule |\n|---|---|\n| x | one of: |'],
    [
      'a repeated value',
      '| Value | Rule |\n|---|---|\n| x | string |\n| x | number |',
    ],
    ['no rows', '| Value | Rule |\n|---|---|'],
    [
      'a limit too large to be finite',
      `| Value | Rule |\n|---|---|\n| x | at most ${'9'.repeat(400)} |`,
    ],
    [
      'a missing separator',
      '| Value | Rule |\n| x | sparkly |\n| y | string |',
    ],
    [
      'a repeated column',
      '| Value | Rule | RULE |\n|---|---|---|\n| x | sparkly | string |',
    ],
  ] as const) {
    it(`fails closed on ${what}`, () => {
      assert.throws(() => fromTable('t', md), SyntaxError);
    });
  }
});

// The loop the contract exists for: an agent proposes a call, the contract
// answers in a sentence, and the agent's next attempt is judged by the same
// contract. The agent here is a stand-in that reads the sentence and fixes
// the field it names, which is what the message is designed to make easy.
describe('an agent correcting itself from the contract', () => {
  const refund = fromTable('refund', table);

  function standInAgent(feedback: readonly string[]): Record<string, unknown> {
    const attempt: Record<string, unknown> = {
      amount: '120',
      reason: 'customer asked',
      approvedBy: 'dana',
    };
    for (const sentence of feedback) {
      if (sentence.startsWith('refund.amount ')) attempt['amount'] = 120;
      if (sentence.startsWith('refund.reason '))
        attempt['reason'] = 'requested';
    }
    return attempt;
  }

  it('turns every broken rule into feedback the next attempt satisfies', () => {
    const first = refund.check(standInAgent([]));
    assert.equal(first.ok, false);
    const feedback = first.violations.map(({ message }) => message);
    assert.deepStrictEqual(feedback, [
      'refund.amount must be a safe integer and be a positive number and be at most 5000',
      "refund.reason must be one of 'duplicate', 'fraud', 'requested'",
    ]);
    assert.equal(refund.check(standInAgent(feedback)).ok, true);
  });
});
