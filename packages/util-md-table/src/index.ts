// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * A function run on the text of a table cell, returning the text to keep.
 * @since 3.0.0
 * @category Text Processing
 */
export type CellTransform = (value: string) => string;

function splitRow(row: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let consecutiveBackslashes = 0;
  let startsWithDelimiter = false;
  let endsWithDelimiter = false;

  for (let i = 0; i < row.length; i++) {
    const character = row.charAt(i);
    const isDelimiter = character === '|' && consecutiveBackslashes % 2 === 0;

    if (isDelimiter) {
      startsWithDelimiter ||= i === 0;
      cells.push(cell.trim());
      cell = '';
      consecutiveBackslashes = 0;
      endsWithDelimiter = true;
    } else {
      // The backslash is there to keep the pipe from ending the cell, so it is
      // not part of the content.
      cell =
        character === '|' ? `${cell.slice(0, -1)}|` : `${cell}${character}`;
      consecutiveBackslashes =
        character === '\\' ? consecutiveBackslashes + 1 : 0;
      endsWithDelimiter = false;
    }
  }
  cells.push(cell.trim());

  if (startsWithDelimiter) {
    cells.shift();
  }
  if (endsWithDelimiter) {
    cells.pop();
  }
  return cells;
}

/**
 * Parses a Markdown table into an array of row objects keyed by header cell.
 *
 * A pipe escaped as `\|` is part of the cell's content, where it reads as a
 * plain `|`. Any other Markdown in a cell is left as written.
 * @since 1.0.0
 * @category Text Processing
 * @param mdTbl A markdown table as a string.
 * @param cellTransform A function run on the contents of each cell.
 * @param attribCellTransform A transform only for attribute (header) cells.
 * @returns An array of objects, one per data row.
 * @example
 * ```ts
 * import { mdTbl2json } from '@openinf/util-md-table';
 *
 * const rows = mdTbl2json(`
 * | Name | Role |
 * | ---- | ---- |
 * | Ada  | lead |
 * | Alan | dev  |
 * `);
 *
 * rows.length; // ↪ 2
 * rows[0]?.['Name']; // ↪ 'Ada'
 * mdTbl2json('| A |\n| - |\n| x |', (cell) => cell.toUpperCase())[0]?.['A']; // ↪ 'X'
 * ```
 */
export function mdTbl2json(
  mdTbl: string,
  cellTransform?: CellTransform,
  attribCellTransform?: CellTransform
): Record<string, string>[] {
  const allRows = mdTbl
    .split('\n')
    .map((row) => row.trim())
    .filter((row) => row && row.length);

  let allAttributes: string[] = [];
  const jsonTbl: Record<string, string>[] = [];

  allRows.forEach((row, index) => {
    if (index === 0) {
      // These become the keys in each object of the array of objects.
      const cells = splitRow(row);

      allAttributes = cells.map((value) => {
        const cell = cellTransform ? cellTransform(value) : value;
        return attribCellTransform ? attribCellTransform(cell) : cell;
      });
    } else if (index > 1) {
      let cells = splitRow(row);

      cells = cells.map((value) =>
        cellTransform ? cellTransform(value) : value
      );

      const cellsMap = new Map<string, string>();

      // A row with fewer cells than the header leaves the remaining attributes
      // unset rather than writing `undefined` into a Record<string, string>,
      // and costs only the cells it has: a wide header over many short rows
      // would otherwise walk the whole header once for every row.
      const width = Math.min(allAttributes.length, cells.length);
      for (let i = 0; i < width; i++) {
        // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- oxlint-tsgolint doesn't currently honor noUncheckedIndexedAccess; tsc does require this.
        cellsMap.set(allAttributes[i]!, cells[i]!);
      }

      jsonTbl.push(Object.fromEntries(cellsMap));
    }
  });

  return jsonTbl;
}
