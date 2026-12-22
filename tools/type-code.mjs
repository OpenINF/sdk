/**
 * @file Write each type expression in the API reference as one piece of code.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/type-code
 */

// The Markdown plugin writes a type such as `Record<string, unknown>` as a
// code span per name, with the brackets and commas left between them as
// prose: `Record`\<`string`, `unknown`\>. Rendered, that is a row of separate
// chips with loose punctuation between, which reads as broken rather than as
// one type. It does so in order to link the names that have pages, and a link
// cannot sit inside a Markdown code span.
//
// So a paragraph that is nothing but such a type is rewritten as one HTML
// `<code>` element, with the names' links kept as Markdown links inside it,
// which Markdown allows there. The portal renders Markdown with HTML enabled
// and allows `code` and `a` through its sanitizer, so the page shows one
// piece of code whose linked names still link.
//
// The test for "nothing but a type" is strict on purpose: every part of the
// line has to be a code span, a linked code span, punctuation, or a type
// keyword, and the line has to be a paragraph of its own. A sentence that
// starts with a code span has words in it and is left alone. Which text is a
// paragraph or a table row is left to a real Markdown parser, remark with
// GFM, so code blocks, HTML blocks, lists and quotes are read the way the
// portal reads them.

import { remark } from 'remark';
import remarkGfm from 'remark-gfm';

// One part of a type line. The order matters: a link is tried before a bare
// bracket, and an emphasized keyword before a bare asterisk could match. The
// keywords are the type operators a generated type can hold.
const PART =
  /`(?<code>[^`]+)`|\[`(?<label>[^`]+)`\]\((?<href>[^()\s]+)\)|\*(?<em>extends|keyof|typeof|readonly|is|infer|new|unique|asserts|in|out)\*|\b(?:extends|keyof|typeof|readonly|is|infer|new|unique|asserts|in|out)\b|\\[<>|[\]{}*_]|\.\.\.|\((?:\w+\??(?:, \w+\??)*)?\)|[\s,&|()=>:;?{}[\]]/y;

/**
 * Escapes the text of a code span for use as Markdown inside HTML, where it
 * is no longer protected by the backticks.
 * In a table cell a `\|` is left as it is: it is how a cell writes a pipe
 * inside a code span, and doubling its backslash would let the pipe end the
 * cell. Anywhere else a backslash in a code span is literal text, so each
 * one is escaped.
 * @param {string} text The code span's text.
 * @param {boolean} inTable Whether the span sits in a table cell.
 * @returns The same text, safe to place between `<code>` and `</code>`.
 */
function escapeCode(text, inTable) {
  const special = inTable ? /\\(?!\|)|[`*_~[\]]/g : /[\\`*_~[\]]/g;
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(special, '\\$&');
}

/**
 * Rewrites one line's parts if they are all parts of a type expression.
 * @param {string} line One line of a generated page.
 * @param {boolean} inTable Whether the line is a table cell.
 * @returns The rewritten line and how many code spans it held, or
 *   `undefined` when the line holds anything else.
 */
function typeParts(line, inTable) {
  let out = '';
  let spans = 0;
  PART.lastIndex = 0;

  while (PART.lastIndex < line.length) {
    const start = PART.lastIndex;
    const match = PART.exec(line);
    if (match === null || match.index !== start) return undefined;

    const { code, label, href, em } = match.groups ?? {};
    if (code !== undefined) {
      spans += 1;
      out += escapeCode(code, inTable);
    } else if (label !== undefined) {
      spans += 1;
      out += `[${escapeCode(label, inTable)}](${href})`;
    } else if (em !== undefined) {
      out += em;
    } else {
      out += match[0];
    }
  }

  return { out, spans };
}

/**
 * Rewrites a paragraph if it is a type expression made of several code
 * spans. A long type, such as an object type or a union, runs over several
 * lines; they become one element, which renders them as one line of code.
 * @param {string[]} lines The lines of one paragraph.
 * @param {boolean} [inTable] Whether the paragraph is a table cell.
 * @param {number} [column] The column the paragraph starts at, which its
 *   later lines are indented to so that they stay in its list item.
 * @returns The paragraph as one `<code>` element, or `undefined` to leave it.
 */
function typeParagraph(lines, inTable = false, column = 0) {
  const parts = [];
  for (const line of lines) {
    const part = typeParts(line, inTable);
    if (part === undefined) return undefined;
    parts.push(part);
  }
  if (parts.reduce((sum, part) => sum + part.spans, 0) < 2) return undefined;

  // Several code spans joined by `is` or `in` can still be a sentence, as in
  // `Foo` is `Bar`, so a type also needs something only a type has: type
  // arguments, a union or intersection, an arrow, brackets or braces, a type
  // operator. A link to a type's page is not enough on its own, since prose
  // links to types too, so links are set aside before looking.
  const text = lines.join(' ').replace(/\[`[^`]+`\]\([^()\s]+\)/g, '`link`');
  if (
    !/\\[<|[{]|[&{[]|=>|\*(?:extends|keyof|typeof)\*|\b(?:extends|keyof|typeof)\b/.test(
      text
    )
  ) {
    return undefined;
  }

  // Later lines keep the paragraph's indentation, which is what keeps them
  // inside a list item; only the extra indentation of hanging lines goes.
  const body = parts
    .map((part) => part.out.trim())
    .join(`\n${' '.repeat(column)}`);
  return `<code class="sdk-type">${body}</code>`;
}

/**
 * Rewrites each cell of a table row that is a type made of several code
 * spans, keeping the anchor the plugin puts before a type parameter's name.
 * @param {string} row One row of a Markdown table.
 * @returns The row with each such cell as one `<code>` element.
 */
function typeRow(row) {
  return row
    .split(/(?<!\\)\|/)
    .map((cell, index, cells) => {
      if (index === 0 || index === cells.length - 1) return cell;
      const [, anchor = '', rest = ''] =
        cell.trim().match(/^(<a id="[^"]*"><\/a> )?(.*)$/) ?? [];
      const joined = typeParagraph([rest], true);
      return joined === undefined ? cell : ` ${anchor}${joined} `;
    })
    .join('|');
}

/**
 * Rewrites every type paragraph and table row of one page.
 * @param {string} markdown A generated page.
 * @returns The page with each type paragraph as one piece of code.
 */
export function joinTypeCode(markdown) {
  /** @type {{ start: number, end: number, text: string }[]} */
  const edits = [];

  /**
   * @typedef {object} Node A node of the page, as far as it is read here.
   * @property {string} type The kind of node.
   * @property {{
   *   start: { offset?: number | undefined, column: number },
   *   end: { offset?: number | undefined },
   * } | undefined} [position] Where the node is in the page.
   * @property {Node[] | undefined} [children] The nodes inside it.
   */

  /**
   * Collects the edits under one node of the page.
   * @param {Node} node A node of the page.
   * @param {boolean} nested Whether it sits in a list item, footnote or
   *   other container, whose content its lines must stay indented to.
   */
  const visit = (node, nested) => {
    const { position } = node;
    let start = position?.start.offset;
    const end = position?.end.offset;
    if (position === undefined || start === undefined || end === undefined) {
      return;
    }

    if (node.type === 'paragraph') {
      // In a container, later lines are indented to the paragraph's own
      // column, which keeps them inside it. At the top, spaces before the
      // paragraph go, as its hanging lines' extra indentation does.
      let column = position.start.column - 1;
      const lineStart = start - column;
      if (!nested && /^ *$/.test(markdown.slice(lineStart, start))) {
        start = lineStart;
        column = 0;
      } else if (!nested) {
        column = 0;
      }
      const source = markdown.slice(start, end);
      const text = typeParagraph(source.split('\n'), false, column);
      if (text !== undefined) edits.push({ start, end, text });
    } else if (node.type === 'tableRow') {
      const source = markdown.slice(start, end);
      const text = typeRow(source);
      if (text !== source) edits.push({ start, end, text });
    } else if (node.type !== 'blockquote') {
      // A quote's later lines start with its marker, which a type can't
      // hold, so quotes are left as they are.
      for (const child of node.children ?? []) {
        visit(child, nested || node.type !== 'root');
      }
    }
  };
  visit(remark().use(remarkGfm).parse(markdown), false);

  let out = markdown;
  for (const { start, end, text } of edits.reverse()) {
    out = out.slice(0, start) + text + out.slice(end);
  }
  return out;
}
