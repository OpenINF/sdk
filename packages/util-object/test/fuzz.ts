// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Generated input rather than chosen examples. A failure prints the smallest
// input that causes it, and the seed to repeat it with.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import fc from 'fast-check';

import { deepMerge } from '../src/index';

type Tree = { [key: string]: unknown };

const UNSAFE = ['__proto__', 'constructor', 'prototype'];

const isTree = (value: unknown): value is Tree =>
  typeof value === 'object' &&
  value !== null &&
  Object.getPrototypeOf(value) === Object.prototype;

interface Pair {
  t: Tree;
  s: Tree;
  above: Tree[];
}

/**
 * The same merge written plainly: every pair in turn, level by level, with no
 * record of the ones already merged.
 * @param target The object to merge into.
 * @param source The object to merge from.
 * @returns The changed `target`.
 */
function plainMerge(target: Tree, source: Tree): Tree {
  const queue: Pair[] = [{ t: target, s: source, above: [] }];

  for (const { t, s, above } of queue) {
    if (above.includes(s)) throw new Error('circular');
    if (t === s) continue;

    for (const name of Object.keys(s)) {
      if (UNSAFE.includes(name)) continue;

      const next = s[name];
      const held = Object.hasOwn(t, name) ? t[name] : undefined;

      if (isTree(next) && isTree(held)) {
        queue.push({ t: held, s: next, above: [...above, s] });
      } else {
        t[name] = next;
      }
    }
  }
  return target;
}

/**
 * Runs a merge on copies, so that two merges can be given the same input.
 * @param merge The merge to run.
 * @param target The object to merge into.
 * @param source The object to merge from.
 * @returns What came of it: the merged object, or that it was refused.
 */
function outcomeOf(
  merge: (target: Tree, source: Tree) => Tree,
  target: Tree,
  source: Tree
): unknown {
  try {
    return merge(structuredClone(target), structuredClone(source));
  } catch {
    return 'refused as circular';
  }
}

/** Few keys, so that a target and a source often share one. */
const key = fc.oneof(
  { weight: 9, arbitrary: fc.constantFrom('a', 'b', 'c') },
  { weight: 1, arbitrary: fc.constantFrom(...UNSAFE) }
);

const { tree } = fc.letrec<{ tree: Tree; value: unknown }>((tie) => ({
  value: fc.oneof(
    { depthSize: 'medium', withCrossShrink: true },
    fc.integer(),
    fc.constantFrom(null, undefined, 'text'),
    fc.array(fc.integer(), { maxLength: 2 }),
    tie('tree')
  ),
  // Entries, because assigning `__proto__` would set the prototype instead.
  tree: fc
    .array(fc.tuple(key, tie('value')), { maxLength: 4 })
    .map((entries) => Object.fromEntries(entries)),
}));

/**
 * Layers of objects in which each one holds the next under every key. Merging
 * them reaches one pair along many paths, which is what the function's record
 * of the pairs it has already merged is for.
 */
const shared = fc
  .array(fc.tuple(fc.subarray(['a', 'b', 'c'], { minLength: 1 }), tree), {
    minLength: 2,
    maxLength: 6,
  })
  .map((layers) => {
    let below: Tree = {};
    for (const [keys, own] of layers) {
      const held = below;
      below = { ...own, ...Object.fromEntries(keys.map((k) => [k, held])) };
    }
    return below;
  });

describe(`${deepMerge.name}, on generated objects`, () => {
  it('should give what a plain merge gives', () => {
    const input = fc.oneof(tree, shared);

    fc.assert(
      fc.property(input, input, (target, source) => {
        assert.deepStrictEqual(
          outcomeOf((t, s) => deepMerge(t, s, 100), target, source),
          outcomeOf(plainMerge, target, source)
        );
      })
    );
  });

  it('should never change a prototype', () => {
    fc.assert(
      fc.property(fc.oneof(tree, shared), tree, (target, source) => {
        const merged = deepMerge(structuredClone(target), source);

        assert.strictEqual(Object.getPrototypeOf(merged), Object.prototype);
        assert.deepStrictEqual(Object.keys(Object.prototype), []);
      })
    );
  });

  it('should leave a target that already holds the source alone', () => {
    fc.assert(
      fc.property(fc.oneof(tree, shared), (source) => {
        const once = deepMerge({}, structuredClone(source), 100);
        const twice = deepMerge(
          structuredClone(once),
          structuredClone(source),
          100
        );

        assert.deepStrictEqual(twice, once);
      })
    );
  });
});
