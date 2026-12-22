/**
 * @file Leave the default value blank for a parameter that has none.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/default-values
 */

// Once one parameter of a function has a default, the Markdown plugin adds a
// column for it and writes `undefined` in the row of every other one. That
// reads as though a required argument could be left out. A dash says there is
// no default.

const HEADER = '| Parameter | Type | Default value |';
const NONE = '`undefined`';

/**
 * Replaces the `undefined` the plugin writes for a missing default value.
 * @param {string} markdown A generated page.
 * @returns {string} The page, with a dash in place of each.
 */
export function blankMissingDefaults(markdown) {
  let inTable = false;
  // The fence that closes the code block being read, if one is open. A table
  // in an example is left as its author wrote it.
  let fence = '';

  return markdown
    .split('\n')
    .map((line) => {
      const text = line.trimStart();
      const marks = /^(?:`{3,}|~{3,})/.exec(text)?.[0] ?? '';
      const info = text.slice(marks.length).trim();
      if (fence !== '') {
        if (marks.startsWith(fence) && info === '') fence = '';
        return line;
      }
      // A backtick after the marks makes it a code span, not a fence.
      if (marks !== '' && !(marks[0] === '`' && info.includes('`'))) {
        fence = marks;
        inTable = false;
        return line;
      }

      if (line.startsWith(HEADER)) inTable = true;
      else if (!line.startsWith('|')) inTable = false;
      if (!inTable) return line;

      // A pipe inside a cell, as in a union type, is escaped.
      const cells = line.split(/(?<!\\)\|/);
      if (cells[3]?.trim() !== NONE) return line;
      cells[3] = ' - ';
      return cells.join('|');
    })
    .join('\n');
}
