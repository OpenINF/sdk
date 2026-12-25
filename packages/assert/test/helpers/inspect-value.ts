// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { inspectValue } from '../../src/helpers/inspect-value';

const hasTemporal = typeof Temporal !== 'undefined';

/** Describes a value on one line. */
function oneLine(value: unknown): string {
  return inspectValue(value).replaceAll(/\s+/g, ' ');
}

describe(inspectValue.name, () => {
  it('should format numbers as their literal', () => {
    assert.strictEqual(inspectValue(1), '1');
  });

  it('should format strings with quotes', () => {
    assert.strictEqual(inspectValue('foo'), "'foo'");
  });

  it('should format objects', () => {
    assert.ok(inspectValue({ a: 1 }).includes('a: 1'));
  });

  it('should format arrays', () => {
    assert.ok(inspectValue([1, 2]).includes('1'));
    assert.ok(inspectValue([1, 2]).includes('2'));
  });

  it('should write out Temporal objects', { skip: !hasTemporal }, () => {
    const due = Temporal.PlainDate.from('2026-12-31');
    const shown = 'Temporal.PlainDate <2026-12-31>';
    assert.strictEqual(inspectValue(due), shown);
    assert.strictEqual(
      oneLine({ a: [{ due }] }),
      `{ a: [ { due: ${shown} } ] }`
    );
    assert.strictEqual(oneLine(new Set([due])), `Set(1) { ${shown} }`);
    assert.strictEqual(
      oneLine(new Map([['due', due]])),
      `Map(1) { 'due' => ${shown} }`
    );
    assert.strictEqual(
      oneLine(
        Temporal.ZonedDateTime.from('2026-12-31T10:00[America/New_York]')
      ),
      'Temporal.ZonedDateTime <2026-12-31T10:00:00-05:00[America/New_York]>'
    );
  });

  it(
    'should show the rest of a value with a Temporal object as before',
    { skip: !hasTemporal },
    () => {
      const make = (due: unknown): unknown => {
        const holes: unknown[] = [];
        holes[2] = Object.freeze({ due });
        const bare = Object.assign(Object.create(null) as object, { due });
        const cycle: Record<string, unknown> = { holes, bare, at: new Date(0) };
        cycle['self'] = cycle;
        return cycle;
      };
      const due = Temporal.PlainDate.from('2026-12-31');
      assert.strictEqual(
        inspectValue(make(due)),
        inspectValue(make('here')).replaceAll(
          "'here'",
          'Temporal.PlainDate <2026-12-31>'
        )
      );
    }
  );

  it(
    'should leave a string that looks like a stand-in alone',
    { skip: !hasTemporal },
    () => {
      const due = Temporal.PlainDate.from('2026-12-31');
      const shown = 'Temporal.PlainDate <2026-12-31>';
      for (const mark of ['@openinf/assert:', '@openinf/assert::']) {
        const text = `Symbol(${mark}${shown})`;
        assert.strictEqual(
          oneLine({ due, text }),
          `{ due: ${shown}, text: '${text}' }`
        );
      }
    }
  );

  it(
    'should show the properties given to a Temporal object',
    { skip: !hasTemporal },
    () => {
      const due = Object.assign(Temporal.PlainDate.from('2026-12-31'), {
        note: 'a',
      });
      assert.strictEqual(
        oneLine({ due }),
        "{ due: Temporal.PlainDate <2026-12-31> { note: 'a' } }"
      );
      const tagged = Object.assign(Temporal.PlainDate.from('2026-12-31'), {
        [Symbol('note')]: 'a',
      });
      assert.strictEqual(
        oneLine(tagged),
        "Temporal.PlainDate <2026-12-31> { Symbol(note): 'a' }"
      );
      const built = Object.assign(Temporal.PlainDate.from('2026-12-31'), {
        constructor: Object,
      });
      assert.strictEqual(
        oneLine(built),
        'Temporal.PlainDate <2026-12-31> { constructor: [Function: Object] }'
      );
    }
  );

  it(
    'should not look into what it does not show',
    { skip: !hasTemporal },
    () => {
      let reads = 0;
      const hidden = new Proxy([], {
        ownKeys: () => {
          reads += 1;
          return ['length'];
        },
      });
      const value = Object.defineProperty(
        { due: Temporal.PlainDate.from('2026-12-31') },
        'cache',
        { value: hidden }
      );
      assert.strictEqual(
        oneLine(value),
        '{ due: Temporal.PlainDate <2026-12-31> }'
      );
      assert.strictEqual(reads, 0);
    }
  );
});
