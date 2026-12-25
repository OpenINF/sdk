// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isDeepEqual } from '../../src/guards/is-deep-equal';

/** Wraps a value deeper than the comparison goes before it records pairs. */
function nest(value: unknown, depth: number): unknown {
  let nested = value;
  for (let level = 0; level < depth; level += 1) nested = { nested };
  return nested;
}

const hasTemporal = typeof Temporal !== 'undefined';

describe(isDeepEqual.name, () => {
  it('should compare two values either way around', () => {
    assert.strictEqual(isDeepEqual({ a: [1] }, { a: [1] }), true);
    assert.strictEqual(isDeepEqual({ a: [1] }, { a: [2] }), false);
    assert.strictEqual(isDeepEqual({ a: undefined }, {}), false);
    assert.strictEqual(isDeepEqual({}, { a: undefined }), false);
    assert.strictEqual(isDeepEqual({ a: 1, b: 2 }, { b: 2, a: 1 }), true);
  });

  it('should tell holes and extra properties of arrays apart', () => {
    assert.strictEqual(isDeepEqual(new Array(1), [undefined]), false);
    assert.strictEqual(isDeepEqual(new Array(1), new Array(1)), true);
    const named = (key: string): unknown =>
      Object.assign(new Array(1), { [key]: 1 });
    assert.strictEqual(isDeepEqual(named('x'), [1]), false);
    assert.strictEqual(isDeepEqual(named('x'), named('x')), true);
    assert.strictEqual(isDeepEqual(named('x'), named('y')), false);
  });

  it('should compare enumerable symbol keys only', () => {
    const key = Symbol('key');
    assert.strictEqual(isDeepEqual({ [key]: 1 }, { [key]: 1 }), true);
    assert.strictEqual(isDeepEqual({ [key]: 1 }, { [key]: 2 }), false);
    assert.strictEqual(isDeepEqual({ [key]: 1 }, {}), false);
    const hidden = Object.defineProperty({}, key, { value: 1 });
    assert.strictEqual(isDeepEqual(hidden, {}), true);
  });

  it('should end on a cycle met after many other objects', () => {
    const cycle = (length: number, end: number): object => {
      const first: Record<string, unknown> = { end };
      let node = first;
      for (let index = 1; index < length; index += 1) {
        node = { next: node, end: index };
      }
      first['next'] = node;
      return node;
    };
    assert.strictEqual(isDeepEqual(cycle(200, 0), cycle(200, 0)), true);
    assert.strictEqual(isDeepEqual(cycle(200, 0), cycle(200, -1)), false);
    assert.strictEqual(isDeepEqual(cycle(1, 0), cycle(1, 0)), true);
  });

  it('should compare a graph with exponentially many paths in good time', () => {
    const layered = (leaf: unknown): unknown => {
      let node = leaf;
      for (let depth = 0; depth < 40; depth += 1) node = { a: node, b: node };
      return node;
    };
    const started = performance.now();
    assert.strictEqual(isDeepEqual(layered(1), layered(1)), true);
    assert.strictEqual(isDeepEqual(layered(1), layered(2)), false);
    assert.ok(performance.now() - started < 1000);
  });

  it('should forget a failed match of set members at any depth', () => {
    const set = (...ids: number[]): Set<unknown> =>
      new Set(ids.map((id) => ({ id, deep: { id } })));
    assert.strictEqual(
      isDeepEqual(nest(set(1, 2, 3), 80), nest(set(3, 1, 2), 80)),
      true
    );
    assert.strictEqual(
      isDeepEqual(nest(set(1, 2, 3), 80), nest(set(3, 1, 4), 80)),
      false
    );
    // The first two members to be tried compare the shared objects, and differ
    // in their ids. Were that pair remembered, the next two would pass.
    const sharing = (value: number, ...ids: number[]): Set<unknown> => {
      const deep = { value };
      return new Set(ids.map((id) => ({ deep, id })));
    };
    assert.strictEqual(
      isDeepEqual(nest(sharing(1, 1, 2), 80), nest(sharing(2, 2, 1), 80)),
      false
    );
  });

  it('should compare Temporal objects by value', { skip: !hasTemporal }, () => {
    const pairs: [make: () => unknown, other: unknown][] = [
      [
        () => Temporal.PlainDate.from('2026-01-01'),
        Temporal.PlainDate.from('2027-01-01'),
      ],
      [
        () => Temporal.PlainTime.from('10:00'),
        Temporal.PlainTime.from('10:00:00.000000001'),
      ],
      [
        () => Temporal.PlainDateTime.from('2026-01-01T10:00'),
        Temporal.PlainDateTime.from('2026-01-01T10:01'),
      ],
      [
        () => Temporal.PlainYearMonth.from('2026-01'),
        Temporal.PlainYearMonth.from('2026-02'),
      ],
      [
        () => Temporal.PlainMonthDay.from('01-01'),
        Temporal.PlainMonthDay.from('01-02'),
      ],
      [
        () => Temporal.Instant.from('2026-01-01T00:00Z'),
        Temporal.Instant.from('2026-01-01T00:00:00.000000001Z'),
      ],
      [
        () => Temporal.ZonedDateTime.from('2026-01-01T00:00[UTC]'),
        Temporal.ZonedDateTime.from('2026-01-01T00:00+00:00[Africa/Abidjan]'),
      ],
      [
        () => Temporal.Duration.from({ hours: 1 }),
        Temporal.Duration.from({ minutes: 60 }),
      ],
    ];
    for (const [make, other] of pairs) {
      const name = String(other);
      assert.strictEqual(isDeepEqual(make(), make()), true, name);
      assert.strictEqual(isDeepEqual(make(), other), false, name);
      assert.strictEqual(isDeepEqual({ at: make() }, { at: make() }), true);
      assert.strictEqual(isDeepEqual({ at: make() }, { at: other }), false);
      assert.strictEqual(
        isDeepEqual(new Set([make(), other]), new Set([other, make()])),
        true
      );
    }
  });

  it(
    'should tell Temporal objects of another kind apart',
    { skip: !hasTemporal },
    () => {
      const date = Temporal.PlainDate.from('2026-01-01');
      assert.strictEqual(
        isDeepEqual(date, date.withCalendar('gregory')),
        false
      );
      assert.strictEqual(isDeepEqual(date, date.toPlainDateTime()), false);
      assert.strictEqual(isDeepEqual(date, new Date(0)), false);
      assert.strictEqual(isDeepEqual(date, {}), false);
      assert.strictEqual(isDeepEqual(new Map(), date), false);
      const impostor = (): unknown =>
        Object.create(Temporal.PlainDate.prototype);
      assert.strictEqual(isDeepEqual(date, impostor()), false);
      assert.strictEqual(isDeepEqual(impostor(), impostor()), false);
      // Clocks there went back by 8 seconds in 1854, and an offset prints to
      // the minute, so these two moments have one string.
      const kolkata = (seconds: number): Temporal.ZonedDateTime =>
        Temporal.Instant.fromEpochMilliseconds(
          seconds * 1000
        ).toZonedDateTimeISO('Asia/Kolkata');
      const before = kolkata(-3_645_237_209);
      const after = kolkata(-3_645_237_201);
      if (before.toString() === after.toString()) {
        assert.strictEqual(isDeepEqual(before, after), false);
      }
    }
  );

  it('should compare the Temporal objects of a polyfill by value', () => {
    class PlainDate {
      readonly #iso: string;
      constructor(iso: string) {
        this.#iso = iso;
      }
      toString(): string {
        return this.#iso;
      }
      get [Symbol.toStringTag](): string {
        return 'Temporal.PlainDate';
      }
    }
    const date = new PlainDate('2026-01-01');
    assert.strictEqual(isDeepEqual(date, new PlainDate('2026-01-01')), true);
    assert.strictEqual(isDeepEqual(date, new PlainDate('2027-01-01')), false);
    // Another tagged class is not taken at its word.
    class Other extends PlainDate {
      override get [Symbol.toStringTag](): string {
        return 'Other';
      }
    }
    assert.strictEqual(isDeepEqual(new Other('a'), new Other('a')), false);
  });
});
