// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runInNewContext } from 'node:vm';

import { _exceedsDisplayBudget } from '../../src/_internal/_exceeds-display-budget';
import { _stringifyValue } from '../../src/_internal/_stringify-value';
import { assertEqual } from '../../src/assertions/assert-equal';
import { assertValue } from '../../src/assertions/assert-value';
import { AssertionError } from '../../src/errors/assertion-error';
import { inspectValue } from '../../src/helpers/inspect-value';

/** Two paths to one object at each of 40 levels: 2 ** 40 leaves shown. */
function ladder(properties: Record<string, unknown> = {}): unknown {
  let node: unknown = { leaf: true };
  for (let level = 0; level < 40; level += 1) {
    node = { ...properties, left: node, right: node };
  }
  return node;
}

function quickly<T>(run: () => T): T {
  const started = performance.now();
  const result = run();
  assert.ok(performance.now() - started < 2000);
  return result;
}

describe(_exceedsDisplayBudget.name, () => {
  it('should count a shared object every time it is reached', () => {
    const shared = { a: 1, b: 2 };
    assert.strictEqual(
      _exceedsDisplayBudget({ x: shared, y: shared }, 6),
      false
    );
    assert.strictEqual(
      _exceedsDisplayBudget({ x: shared, y: shared }, 5),
      true
    );
  });

  it('should count a cycle once', () => {
    const cycle: Record<string, unknown> = { a: 1 };
    cycle['self'] = cycle;
    assert.strictEqual(_exceedsDisplayBudget(cycle, 2), false);
  });

  it('should count Map and Set entries', () => {
    assert.strictEqual(_exceedsDisplayBudget(new Map([[1, 2]]), 2), false);
    assert.strictEqual(_exceedsDisplayBudget(new Map([[1, 2]]), 1), true);
    assert.strictEqual(_exceedsDisplayBudget(new Set([1, 2, 3]), 2), true);
  });

  it('should refuse a wide Map, Set, or typed array before enumerating it', () => {
    const buffer = new Uint8Array(50_000_000);
    const shown = quickly(() => _exceedsDisplayBudget(buffer));
    assert.strictEqual(shown, true);
    assert.strictEqual(_exceedsDisplayBudget(new Uint8Array(3), 3), false);
    assert.strictEqual(_exceedsDisplayBudget(new Uint8Array(4), 3), true);
    assert.strictEqual(_exceedsDisplayBudget({ inner: buffer }, 10), true);
    const map = new Map([
      [1, 2],
      [3, 4],
    ]);
    Object.defineProperty(map, 'size', { value: 0 });
    assert.strictEqual(_exceedsDisplayBudget(map, 3), true);
    const bytes = new ArrayBuffer(8);
    for (const value of [bytes, new DataView(bytes)]) {
      assert.strictEqual(_exceedsDisplayBudget(value, 8), false);
      assert.strictEqual(_exceedsDisplayBudget(value, 7), true);
    }
  });

  it('should keep counting past a node that cannot be read', () => {
    const { proxy, revoke } = Proxy.revocable({}, {});
    revoke();
    // The unreadable node comes first, so the graph is only reached after it.
    const withRevoked = { proxy, graph: ladder() };
    const withFakeMap = { map: new Proxy(new Map(), {}), graph: ladder() };
    const withBareMap = {
      map: Object.create(Map.prototype) as object,
      graph: ladder(),
    };
    assert.strictEqual(_exceedsDisplayBudget(withRevoked), true);
    assert.strictEqual(_exceedsDisplayBudget(withFakeMap), true);
    assert.strictEqual(_exceedsDisplayBudget(withBareMap), true);
    assert.strictEqual(_exceedsDisplayBudget({ proxy }), false);
  });

  it('should not run getters', () => {
    let ran = false;
    const value = {
      get trap() {
        ran = true;
        return 1;
      },
    };
    assert.strictEqual(_exceedsDisplayBudget(value, 0), false);
    assert.strictEqual(ran, false);
  });

  it('should count an enumerable getter as over budget when it would run', () => {
    let ran = false;
    const value = {
      nested: {
        get trap() {
          ran = true;
          return ladder();
        },
      },
    };
    assert.strictEqual(_exceedsDisplayBudget(value, undefined, true), true);
    assert.strictEqual(_exceedsDisplayBudget(value), false);
    assert.strictEqual(ran, false);
  });

  it('should leave ordinary values to be shown in full', () => {
    assert.strictEqual(_exceedsDisplayBudget({ a: [1, 2, { b: 3 }] }), false);
    assert.strictEqual(_exceedsDisplayBudget('text'), false);
    assert.strictEqual(_exceedsDisplayBudget(null), false);
  });
});

describe('describing a graph that shares one object along many paths', () => {
  it('should show only the top level in inspectValue', () => {
    const shown = quickly(() => inspectValue(ladder()));
    assert.match(shown, /left: \[Object\]/);
  });

  it('should show a getter that returns a big graph only to the top level', () => {
    const value = {
      get trap() {
        return ladder();
      },
    };
    assert.match(
      quickly(() => _stringifyValue(value)),
      /trap: \[Getter/
    );
    assert.match(
      quickly(() => inspectValue(value)),
      /trap: \[Getter/
    );
  });

  it('should show only the top level in _stringifyValue', () => {
    const shown = quickly(() => _stringifyValue(ladder()));
    assert.match(shown, /left: \[Object\]/);
  });

  it('should be as quick for objects with the names a built-in has', () => {
    for (const name of ['size', 'byteLength', 'length']) {
      const shown = quickly(() => _stringifyValue(ladder({ [name]: 1 })));
      assert.match(shown, /left: \[Object\]/);
    }
  });

  it('should cut a wide value short in _stringifyValue', () => {
    for (const value of [
      new Uint8Array(50_000_000).buffer,
      new Uint8Array(5e7),
    ])
      assert.ok(quickly(() => _stringifyValue(value)).length < 1_000_000);
  });

  it('should still fail assertEqual promptly', () => {
    quickly(() =>
      assert.throws(() => assertEqual(ladder(), ladder()), AssertionError)
    );
  });

  it('should still fail assertValue promptly', () => {
    quickly(() =>
      assert.throws(() => assertValue(() => false, ladder()), AssertionError)
    );
  });

  it('should still build an AssertionError message promptly', () => {
    const error = quickly(
      () =>
        new AssertionError(undefined, {
          actual: ladder(),
          expected: 1,
          operator: 'deepStrictEqual',
        })
    );
    assert.match(error.message, /left: \[Object\]/);
  });

  it('should count the properties of an object that only inherits from a built-in', () => {
    for (const { prototype } of [ArrayBuffer, DataView, Map, Set, Uint8Array]) {
      const value = Object.assign(Object.create(prototype) as object, { x: 1 });
      assert.strictEqual(_exceedsDisplayBudget(value, 0), true);
      assert.strictEqual(_exceedsDisplayBudget(value, 1), false);
    }
  });

  it('should cut a built-in short that has lost its prototype', () => {
    const orphan = (value: object): object =>
      Object.setPrototypeOf(value, null) as object;
    let maps = orphan(new Map([['leaf', 1]]));
    let sets = orphan(new Set(['leaf']));
    for (let level = 0; level < 40; level += 1) {
      maps = orphan(
        new Map([
          ['left', maps],
          ['right', maps],
        ])
      );
      sets = orphan(new Set([sets, [sets]]));
    }
    const buffer = orphan(new ArrayBuffer(5_000_000));
    for (const value of [maps, sets, buffer]) {
      assert.ok(quickly(() => _stringifyValue(value)).length < 1_000_000);
    }
  });

  it('should be quick for built-ins that share one object', () => {
    type Pair = (left: unknown, right: unknown) => object;
    const pairs: Pair[] = [
      (left, right) => new Map([[left, right]]).set('right', right),
      (left, right) => new Set([left, [right]]),
      (left, right) => Object.assign(new ArrayBuffer(1), { left, right }),
      (left, right) => Object.assign(new Uint8Array(1), { left, right }),
      (left, right) => [new Error('no', { cause: [left, right] })],
      (left, right) => [new AggregateError([left, right])],
      (left, right) =>
        Object.defineProperty([left, 0], 1, {
          value: right,
          enumerable: false,
        }),
    ];
    for (const pair of pairs) {
      let node: unknown = 'leaf';
      for (let level = 0; level < 40; level += 1) node = pair(node, node);
      quickly(() => _stringifyValue(node));
    }
  });

  it('should not run a buffer accessor that a DataView defines', () => {
    let runs = 0;
    const view = Object.defineProperty(
      new DataView(new ArrayBuffer(8)),
      'buffer',
      {
        get(this: unknown) {
          runs += 1;
          return this;
        },
      }
    );
    assert.strictEqual(_exceedsDisplayBudget(view, 7), true);
    assert.strictEqual(_exceedsDisplayBudget(view, 8), false);
    assert.strictEqual(runs, 0);
  });

  it('should count the bytes of a shared buffer', () => {
    assert.strictEqual(
      _exceedsDisplayBudget(new SharedArrayBuffer(8), 7),
      true
    );
  });

  it('should count the bytes of a buffer every time it is reached', () => {
    const buffer = new ArrayBuffer(10);
    for (const shared of [buffer, new DataView(buffer), new Uint8Array(10)]) {
      const value = [shared, shared];
      assert.strictEqual(_exceedsDisplayBudget(value, 21), true);
      assert.strictEqual(_exceedsDisplayBudget(value, 22), false);
    }
    const many = Array.from({ length: 50_000 }, () => buffer);
    assert.strictEqual(_exceedsDisplayBudget(many), true);
  });

  it('should count a built-in of another realm', () => {
    const cases: [string, number][] = [
      ['new ArrayBuffer(8)', 8],
      ['new SharedArrayBuffer(8)', 8],
      ['new DataView(new ArrayBuffer(8))', 8],
      ['new Uint8Array(8)', 8],
      ['new Map([[1, 2], [3, 4]])', 4],
      ['new Set([1, 2, 3])', 3],
    ];
    for (const [code, size] of cases) {
      const value: unknown = runInNewContext(code);
      assert.strictEqual(_exceedsDisplayBudget(value, size - 1), true, code);
      assert.strictEqual(_exceedsDisplayBudget(value, size), false, code);
    }
  });

  it('should count the properties of a proxy that refuses to be asked', () => {
    const proxy = new Proxy(
      { x: 1 },
      {
        has(): never {
          throw new Error('no');
        },
      }
    );
    assert.strictEqual(_exceedsDisplayBudget(proxy, 0), true);
    assert.strictEqual(_exceedsDisplayBudget(proxy, 1), false);
  });

  it('should not run an iterator that a collection defines', () => {
    for (const collection of [new Map([[1, 2]]), new Set([1, 2])]) {
      Object.defineProperty(collection, Symbol.iterator, {
        *value() {
          for (;;) yield [1, 2];
        },
      });
      assert.strictEqual(_exceedsDisplayBudget(collection, 1), true);
      assert.strictEqual(_exceedsDisplayBudget(collection, 2), false);
    }
  });

  it('should count what a collection gains while it is counted', () => {
    const map = new Map<number, number>();
    const adds = new Proxy(
      {},
      {
        ownKeys(): [] {
          map.set(1, 2);
          return [];
        },
      }
    );
    assert.strictEqual(_exceedsDisplayBudget([map, adds, map], 4), true);
  });
});
