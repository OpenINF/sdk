// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Generated input rather than chosen examples. A failure prints the smallest
// input that causes it, and the seed to repeat it with.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import fc from 'fast-check';

import { and, not, optional, or, type Guard, type Validator } from '../src';

type Name = 'red' | 'round' | 'sweet';
type Fruit = Record<Name, boolean>;

/**
 * Reads an expectation as the logic it states, and says whether a value meets
 * it. `not` applies to the one thing after it. `and` and `or` side by side
 * could be read in two ways, so that is refused.
 * @param expectation The words of the guard.
 * @param value The value.
 * @returns Whether the value is what the words ask for.
 */
function isMetBy(expectation: string, value: Fruit | undefined): boolean {
  const words = expectation.match(/[()]|\w+/g) ?? [];
  let at = 0;

  const term = (): boolean => {
    const word = words[at++];
    if (word === 'not') return !term();
    if (word === '(') {
      const inner = sentence();
      assert.strictEqual(words[at++], ')', expectation);
      return inner;
    }
    assert.strictEqual(word, 'be', expectation);
    const name = words[at++];
    return name === 'undefined'
      ? value === undefined
      : value?.[name as Name] === true;
  };
  const sentence = (): boolean => {
    const terms = [term()];
    const joiner = words[at];
    while (words[at] === 'and' || words[at] === 'or') {
      assert.strictEqual(words[at], joiner, `ambiguous: ${expectation}`);
      at += 1;
      terms.push(term());
    }
    return joiner === 'and' ? terms.every(Boolean) : terms.some(Boolean);
  };

  const met = sentence();
  assert.strictEqual(at, words.length, expectation);
  return met;
}

function has(name: Name): Validator {
  const guard: Validator = (value) =>
    (value as Fruit | undefined)?.[name] === true;
  guard.expectation = `be ${name}`;
  return guard;
}

const { guard } = fc.letrec<{ guard: Validator; several: Validator[] }>(
  (tie) => ({
    guard: fc.oneof(
      { depthSize: 'medium', withCrossShrink: true },
      fc.constantFrom<Name>('red', 'round', 'sweet').map(has),
      tie('guard').map((inner) => not(inner)),
      tie('guard').map((inner) => optional(inner as Guard)),
      tie('several').map((inner) => and(...inner)),
      tie('several').map((inner) => or(...inner))
    ),
    several: fc.array(tie('guard'), { minLength: 1, maxLength: 3 }),
  })
);

const fruit = fc.option(
  fc.record({ red: fc.boolean(), round: fc.boolean(), sweet: fc.boolean() }),
  { nil: undefined }
);

describe('generated combinations of guards', () => {
  it('should do what their expectation says', () => {
    fc.assert(
      fc.property(guard, fruit, (combined, value) => {
        const { expectation = '' } = combined;
        const words =
          typeof expectation === 'function' ? expectation() : expectation;

        assert.strictEqual(combined(value), isMetBy(words, value), words);
      }),
      { numRuns: 2000 }
    );
  });
});
