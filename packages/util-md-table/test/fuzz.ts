// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Generated input rather than chosen examples. A failure prints the smallest
// input that causes it, and the seed to repeat it with.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import fc from 'fast-check';

import { mdTbl2json } from '../src/index';

/** Cell text with the characters that mean something in a table. */
const cell = fc
  .array(
    fc.oneof(
      fc.constantFrom('|', '-', ':', '`', ' ', '__proto__', 'constructor'),
      fc.string({ unit: 'grapheme', maxLength: 4 })
    ),
    { maxLength: 5 }
  )
  // A backslash before a pipe is an escape, and a line break ends the row, so
  // neither can be written in a cell as itself.
  .map((parts) =>
    parts
      .join('')
      .replaceAll(/[\\\r\n]/g, '')
      .trim()
  );

const toRow = (cells: string[]): string =>
  `| ${cells.map((text) => text.replaceAll('|', '\\|')).join(' | ')} |`;

describe(`${mdTbl2json.name}, on generated tables`, () => {
  it('should read back the cells a table was written from', () => {
    const table = fc.integer({ min: 1, max: 5 }).chain((width) => {
      const cells = fc.array(cell, { minLength: width, maxLength: width });
      return fc.tuple(cells, fc.array(cells, { maxLength: 5 }));
    });

    fc.assert(
      fc.property(table, ([header, rows]) => {
        const written = [
          toRow(header),
          `|${' - |'.repeat(header.length)}`,
          ...rows.map(toRow),
        ].join('\n');

        assert.deepStrictEqual(
          mdTbl2json(written),
          rows.map((row) =>
            Object.fromEntries(header.map((name, i) => [name, row[i]]))
          )
        );
      })
    );
  });

  it('should answer for any text without changing a prototype', () => {
    fc.assert(
      fc.property(fc.array(cell), (lines) => {
        for (const row of mdTbl2json(lines.join('\n'))) {
          assert.strictEqual(Object.getPrototypeOf(row), Object.prototype);
        }
      })
    );
  });
});
