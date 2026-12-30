// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isDeepEqualTo } from '../../src/guards/is-deep-equal-to';

// Node.js 22 has none.
const SuppressedErrorClass = (
  globalThis as {
    SuppressedError?: new (error: unknown, suppressed: unknown) => Error;
  }
).SuppressedError;

describe(isDeepEqualTo.name, () => {
  it('should match deeply equal plain objects', () => {
    const guard = isDeepEqualTo({ a: [1, 2], b: { c: 3 } });
    assert.strictEqual(guard({ a: [1, 2], b: { c: 3 } }), true);
  });

  it('should reject objects that differ at any depth', () => {
    const guard = isDeepEqualTo({ a: [1, 2], b: { c: 3 } });
    assert.strictEqual(guard({ a: [1, 3], b: { c: 3 } }), false);
  });

  it('should reject objects with a different set of keys', () => {
    const guard = isDeepEqualTo({ a: 1, b: 2 });
    assert.strictEqual(guard({ a: 1 }), false);
  });

  it('should match deeply equal arrays', () => {
    assert.strictEqual(isDeepEqualTo([1, 2, 3])([1, 2, 3]), true);
    assert.strictEqual(isDeepEqualTo([1, 2, 3])([1, 2]), false);
  });

  it('should use SameValueZero semantics for primitives', () => {
    assert.strictEqual(isDeepEqualTo(NaN)(NaN), true);
    assert.strictEqual(isDeepEqualTo(0)(-0), true);
    assert.strictEqual(isDeepEqualTo(1)('1'), false);
  });

  it('should reject when only one side is an object', () => {
    assert.strictEqual(isDeepEqualTo({ a: 1 })(null), false);
    assert.strictEqual(isDeepEqualTo([1])({ 0: 1, length: 1 }), false);
  });

  it('should distinguish array holes from explicit undefined values', () => {
    assert.strictEqual(isDeepEqualTo([undefined])(new Array(1)), false);
    assert.strictEqual(isDeepEqualTo(new Array(1))([undefined]), false);
  });

  it('should compare array lengths, which no key set reveals', () => {
    // Holes are not keys and `length` is not enumerable, so these pairs have
    // identical enumerable key sets and different contents.
    assert.strictEqual(isDeepEqualTo(new Array(1))(new Array(2)), false);
    assert.strictEqual(
      isDeepEqualTo([1, 2, 3])(Object.assign([1, 2, 3], { length: 4 })),
      false
    );
    assert.strictEqual(isDeepEqualTo([1, 2])([1, 2]), true);
  });

  it('should compare enumerable symbol properties', () => {
    const key = Symbol('key');
    assert.strictEqual(isDeepEqualTo({ [key]: 1 })({ [key]: 1 }), true);
    assert.strictEqual(isDeepEqualTo({ [key]: 1 })({ [key]: 2 }), false);
  });

  it('should compare built-in objects by what they hold', () => {
    const buffer = (...bytes: number[]) => new Uint8Array(bytes).buffer;
    const pairs: [string, () => unknown, () => unknown][] = [
      ['Date', () => new Date(1), () => new Date(2)],
      ['invalid Date', () => new Date(NaN), () => new Date(0)],
      ['RegExp source', () => /same/, () => /other/],
      ['RegExp flags', () => /same/g, () => /same/i],
      ['boxed Number', () => Object(1), () => Object(2)],
      ['boxed String', () => Object('a'), () => Object('b')],
      ['boxed Number and String', () => Object(1), () => Object('1')],
      ['Error message', () => new Error('a'), () => new Error('b')],
      ['Error name', () => new TypeError('a'), () => new RangeError('a')],
      [
        'Error cause',
        () => new Error('a', { cause: { code: 1 } }),
        () => new Error('a', { cause: { code: 2 } }),
      ],
      [
        'AggregateError',
        () => new AggregateError([new Error('a')]),
        () => new AggregateError([new Error('b')]),
      ],
      ...(SuppressedErrorClass === undefined
        ? []
        : [
            [
              'SuppressedError error',
              () => new SuppressedErrorClass(1, 2),
              () => new SuppressedErrorClass(3, 2),
            ] as [string, () => unknown, () => unknown],
            [
              'SuppressedError suppressed',
              () => new SuppressedErrorClass(1, 2),
              () => new SuppressedErrorClass(1, 3),
            ] as [string, () => unknown, () => unknown],
          ]),
      ['ArrayBuffer', () => buffer(1, 2), () => buffer(1, 3)],
      ['ArrayBuffer length', () => buffer(0), () => buffer(0, 0)],
      [
        'DataView',
        () => new DataView(buffer(1, 2), 1),
        () => new DataView(buffer(2, 1), 1),
      ],
      ['typed array', () => new Uint8Array([1]), () => new Uint8Array([2])],
      ['typed array type', () => new Uint8Array(1), () => new Int8Array(1)],
      [
        'NaN in a view',
        () => new Float32Array([NaN]),
        () => new Float32Array(1),
      ],
      [
        'Map value',
        () => new Map([['a', { b: 1 }]]),
        () => new Map([['a', { b: 2 }]]),
      ],
      [
        'Map key',
        () => new Map([[{ a: 1 }, 1]]),
        () => new Map([[{ a: 2 }, 1]]),
      ],
      ['Set', () => new Set([1, { a: 1 }]), () => new Set([1, { a: 2 }])],
      ['Set size', () => new Set([1]), () => new Set([1, 2])],
      ['Map and Set', () => new Map(), () => new Set()],
      ['Date and plain object', () => new Date(0), () => ({})],
    ];
    for (const [name, make, makeOther] of pairs) {
      assert.strictEqual(isDeepEqualTo(make())(make()), true, name);
      assert.strictEqual(isDeepEqualTo(make())(makeOther()), false, name);
      assert.strictEqual(isDeepEqualTo(makeOther())(make()), false, name);
    }
  });

  it('should compare the properties a built-in object was given', () => {
    const at = (note: string) => Object.assign(new Date(0), { note });
    assert.strictEqual(isDeepEqualTo(at('a'))(at('a')), true);
    assert.strictEqual(isDeepEqualTo(at('a'))(at('b')), false);

    const view = (note: string) =>
      Object.assign(new Uint8Array([1, 2]), { note });
    assert.strictEqual(isDeepEqualTo(view('a'))(view('a')), true);
    assert.strictEqual(isDeepEqualTo(view('a'))(view('b')), false);
    assert.strictEqual(isDeepEqualTo(view('a'))(new Uint8Array([1, 2])), false);

    const looped = () => {
      const bytes: Uint8Array & { self?: unknown } = new Uint8Array(1);
      bytes.self = bytes;
      return bytes;
    };
    assert.strictEqual(isDeepEqualTo(looped())(looped()), true);
  });

  it('should read what a built-in object holds past its own properties', () => {
    const hide = <T extends object>(target: T, hidden: object): T => {
      for (const [key, value] of Object.entries(hidden)) {
        Object.defineProperty(target, key, { value });
      }
      return target;
    };
    const none = () => [][Symbol.iterator]();
    const view = (byte: number) =>
      hide(new DataView(new Uint8Array([byte]).buffer), { byteLength: 0 });
    const collection = {
      size: 0,
      entries: none,
      values: none,
      has: () => true,
    };
    const pairs: [string, () => unknown, () => unknown][] = [
      [
        'typed array',
        () => hide(new Uint8Array([1]), { length: 0 }),
        () => hide(new Uint8Array([2]), { length: 0 }),
      ],
      ['DataView', () => view(1), () => view(2)],
      [
        'Map',
        () => hide(new Map([['a', 1]]), { ...collection, get: () => 1 }),
        () => hide(new Map([['a', 2]]), { ...collection, get: () => 1 }),
      ],
      [
        'Set',
        () => hide(new Set([1]), collection),
        () => hide(new Set([2]), collection),
      ],
      [
        'RegExp',
        () => hide(/a/g, { source: 'x', flags: '', global: false }),
        () => hide(/a/, { source: 'x', flags: '', global: false }),
      ],
    ];
    for (const [name, make, makeOther] of pairs) {
      assert.strictEqual(isDeepEqualTo(make())(make()), true, name);
      assert.strictEqual(isDeepEqualTo(make())(makeOther()), false, name);
    }
  });

  it('should tell a built-in object from one that only inherits from it', () => {
    const makers = [() => new Date(0), () => /a/, () => new Error()];
    for (const make of makers) {
      const real = make();
      const fake: unknown = Object.create(
        Object.getPrototypeOf(real) as object
      );
      assert.strictEqual(isDeepEqualTo(real)(fake), false);
      assert.strictEqual(isDeepEqualTo(fake)(real), false);
    }
  });

  it('should match the entries of a Map or a Set in any order', () => {
    const left = new Set([{ a: 1 }, { a: 2 }, { a: 3 }]);
    const right = new Set([{ a: 3 }, { a: 1 }, { a: 2 }]);
    assert.strictEqual(isDeepEqualTo(left)(right), true);

    // One key alone cannot settle these: both are equal, and only the values
    // tell which goes with which.
    const forward = new Map([
      [{ k: 0 }, 1],
      [{ k: 0 }, 2],
    ]);
    const backward = new Map([
      [{ k: 0 }, 2],
      [{ k: 0 }, 1],
    ]);
    assert.strictEqual(isDeepEqualTo(forward)(backward), true);

    // Each entry is matched once, so a repeated one cannot stand for two.
    assert.strictEqual(
      isDeepEqualTo(new Set([{ a: 1 }, { a: 1 }]))(
        new Set([{ a: 1 }, { a: 2 }])
      ),
      false
    );
  });

  it('should not let a failed match vouch for a later comparison', () => {
    const one = { n: 1 };
    const two = { n: 2 };
    // Matching the sets tries `one` against `two` before finding its equal.
    const left = new Set([{ s: one }, { s: { n: 2 } }]);
    const right = new Set([{ s: two }, { s: { n: 1 } }]);
    assert.strictEqual(isDeepEqualTo(right)(left), true);
    assert.strictEqual(isDeepEqualTo([right, two])([left, one]), false);
  });

  it('should compare class instances of the same class', () => {
    class Point {
      public x: number;
      public constructor(x: number) {
        this.x = x;
      }
    }
    class Other extends Point {}
    assert.strictEqual(isDeepEqualTo(new Point(1))(new Point(1)), true);
    assert.strictEqual(isDeepEqualTo(new Point(1))(new Point(2)), false);
    assert.strictEqual(isDeepEqualTo(new Point(1))(new Other(1)), false);
    assert.strictEqual(isDeepEqualTo(new Point(1))({ x: 1 }), false);
  });

  it('should refuse objects whose contents are out of reach', () => {
    const makers = [
      () => Promise.resolve(1),
      () => new WeakMap(),
      () => new URL('https://open.inf.is'),
      () => () => 1,
    ];
    for (const make of makers) {
      assert.strictEqual(isDeepEqualTo(make())(make()), false);
    }
  });

  it('should compare contents, not which objects are shared', () => {
    const shared = { a: 1 };
    const twice = [shared, shared];
    const copies = [{ a: 1 }, { a: 1 }];
    assert.strictEqual(isDeepEqualTo(twice)(copies), true);
    assert.strictEqual(isDeepEqualTo(copies)(twice), true);
    assert.strictEqual(
      isDeepEqualTo([shared, shared])([{ a: 1 }, { a: 2 }]),
      false
    );
  });

  it('should compare an object reached along many paths once', () => {
    const ladder = (leaf: unknown): unknown => {
      let node = leaf;
      for (let level = 0; level < 60; level += 1) node = [node, node];
      return node;
    };
    assert.strictEqual(isDeepEqualTo(ladder(1))(ladder(1)), true);
    assert.strictEqual(isDeepEqualTo(ladder(1))(ladder(2)), false);
  });

  it('should still accept the same non-plain object by reference', () => {
    const date = new Date('2026-01-01');
    assert.strictEqual(isDeepEqualTo(date)(date), true);
  });

  it('should compare circular structures without recursing forever', () => {
    const expected: { name: string; self?: unknown } = { name: 'cycle' };
    expected.self = expected;
    const actual: { name: string; self?: unknown } = { name: 'cycle' };
    actual.self = actual;

    assert.strictEqual(isDeepEqualTo(expected)(actual), true);
    const expectation = isDeepEqualTo(expected).expectation;
    assert.strictEqual(typeof expectation, 'function');
    if (typeof expectation === 'function') {
      assert.doesNotThrow(expectation);
    }
  });

  it('should reject circular structures with different topology', () => {
    const expected: { self?: unknown } = {};
    expected.self = expected;
    const actual = { self: {} };

    assert.strictEqual(isDeepEqualTo(expected)(actual), false);
  });

  it('should not equal a buffer that was transferred with any other', () => {
    const transferred = (): ArrayBuffer => {
      const buffer = new ArrayBuffer(2);
      structuredClone(buffer, { transfer: [buffer] });
      return buffer;
    };
    const buffer = transferred();
    assert.strictEqual(isDeepEqualTo(buffer)(buffer), true);
    assert.strictEqual(isDeepEqualTo(buffer)(transferred()), false);

    const over = (): DataView => {
      const viewed = new ArrayBuffer(2);
      const view = new DataView(viewed);
      structuredClone(viewed, { transfer: [viewed] });
      return view;
    };
    assert.strictEqual(isDeepEqualTo(over())(over()), false);

    // It has the length of an empty array.
    const elements = new Uint8Array(1);
    structuredClone(elements.buffer, { transfer: [elements.buffer] });
    const empty = new Uint8Array();
    assert.strictEqual(isDeepEqualTo(elements)(empty), false);
    assert.strictEqual(isDeepEqualTo(empty)(elements), false);
    assert.strictEqual(isDeepEqualTo(elements)(elements), true);
    assert.strictEqual(isDeepEqualTo(empty)(new Uint8Array()), true);
  });

  it('should tell a built-in from an object that shares its prototype', () => {
    for (const real of [
      new Map([['x', 1]]),
      new Set([1]),
      new DataView(new ArrayBuffer(1)),
      new ArrayBuffer(1),
      new SharedArrayBuffer(1),
      new Date(0),
    ]) {
      const prototype = {};
      Object.setPrototypeOf(real, prototype);
      const fake: unknown = Object.create(prototype);
      assert.strictEqual(isDeepEqualTo(real)(fake), false);
      assert.strictEqual(isDeepEqualTo(fake)(real), false);
    }
  });

  it('should read a typed array once, however often it is reached', () => {
    const many = (): Uint8Array[] =>
      Array.from<Uint8Array>({ length: 1e4 }).fill(new Uint8Array(1e6));
    // Ten billion elements if each were read again.
    assert.strictEqual(isDeepEqualTo(many())(many()), true);
  });

  it('should not read an inherited error or suppressed property', () => {
    let reads = 0;
    class Counting extends Error {
      public get error(): number {
        return (reads += 1);
      }
      public get suppressed(): number {
        return (reads += 1);
      }
    }
    assert.strictEqual(
      isDeepEqualTo(new Counting('a'))(new Counting('a')),
      true
    );
    assert.strictEqual(reads, 0);
  });
});
