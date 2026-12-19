// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { Contract } from './contract';
import { unwrapCode } from './markdown';
import { defaultRuleVocabulary, fromTable } from './table';
import type { RuleVocabulary } from './table';

/**
 * The contracts for one tool: what a call to it must send, and what it must
 * send back. Either may be left out.
 * @category Testing and Comparison Operations
 */
export interface ToolContract {
  /** The tool's name, as an agent calls it. */
  readonly tool: string;
  /** Rules for the call's arguments, whose rows name `<tool>.<path>`. */
  readonly input?: Contract;
  /** Rules for the tool's result, whose rows name `result.<path>`. */
  readonly output?: Contract;
}

const TOOL_HEADING = /^ {0,3}##[ \t]+(?<tool>\S.*)$/;
const PART_HEADING = /^ {0,3}###[ \t]+(?<part>\S.*)$/;
const FENCE = /^ {0,3}(?<fence>`{3,}|~{3,})/;
const SEPARATOR_CELL = /^:?-+:?$/;

// A heading's closing hashes, as in `## search ##`, are not part of its text,
// but hashes with no space before them are, as in `## C#`.
function headingText(raw: string): string {
  const text = raw.trimEnd();
  let end = text.length;
  while (end > 0 && text[end - 1] === '#') end -= 1;
  if (end === text.length) return text;
  if (end === 0) return '';
  return /[ \t]/.test(String(text[end - 1]))
    ? text.slice(0, end).trimEnd()
    : text;
}

function isSeparatorRow(line: string | undefined): boolean {
  const text = line?.trim() ?? '';
  return (
    text.includes('|') &&
    text
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .every((cell) => SEPARATOR_CELL.test(cell.trim()))
  );
}

type Part = 'input' | 'output';

interface OpenPart {
  readonly name: Part;
  readonly rows: string[];
  table: 'before' | 'in' | 'after';
}

/**
 * Reads the contracts for a set of tools from one Markdown document, such as
 * a section of `AGENTS.md`. Each tool has a level-two heading with its name,
 * then an `Input` and an `Output` heading at level three, each over a table
 * of the kind {@link fromTable} reads. Input rows name the tool
 * (`refund.amount`) and output rows name the result (`result.refundId`).
 * Fenced code blocks and any other text are ignored.
 * @example
 * ```ts
 * import { fromToolTables } from '@openinf/contract';
 *
 * const tools = fromToolTables(`
 * ## search
 *
 * ### Output
 *
 * | Value | Rule |
 * | --- | --- |
 * | result.items | non-empty array |
 * `);
 * tools.get('search')?.output?.describe();
 * // => ['result.items must be a non-empty array']
 * ```
 * @param markdown The document.
 * @param vocabulary The rule words the tables may use.
 * @returns The contracts, keyed by tool name.
 * @throws {SyntaxError} When a tool or one of its parts is listed twice, a
 * part is not `Input` or `Output`, a part has no table or more than one, or
 * a table does not compile.
 * @category Testing and Comparison Operations
 */
export function fromToolTables(
  markdown: string,
  vocabulary: RuleVocabulary = defaultRuleVocabulary
): Map<string, ToolContract> {
  const tools = new Map<string, Partial<Record<Part, string[]>>>();
  let tool: string | undefined;
  let current: OpenPart | undefined;
  let fence: string | undefined;
  const lines = markdown.split(/\r?\n/u);

  for (const [index, line] of lines.entries()) {
    const fenceMatch = FENCE.exec(line)?.groups?.['fence'];
    if (fence !== undefined) {
      if (
        fenceMatch !== undefined &&
        fenceMatch.startsWith(fence.charAt(0)) &&
        fenceMatch.length >= fence.length &&
        line.trim() === fenceMatch
      ) {
        fence = undefined;
      }
      continue;
    }
    if (fenceMatch !== undefined) {
      fence = fenceMatch;
      if (current?.table === 'in') current.table = 'after';
      continue;
    }
    const toolMatch = TOOL_HEADING.exec(line);
    if (toolMatch?.groups) {
      tool = unwrapCode(headingText(String(toolMatch.groups['tool'])));
      if (tool === '') {
        throw new SyntaxError(`'${line.trim()}' names no tool`);
      }
      if (tools.has(tool)) {
        throw new SyntaxError(`The tool '${tool}' is listed more than once`);
      }
      tools.set(tool, {});
      current = undefined;
      continue;
    }
    const partMatch = PART_HEADING.exec(line);
    if (partMatch?.groups) {
      const name = headingText(String(partMatch.groups['part'])).toLowerCase();
      const parts = tool === undefined ? undefined : tools.get(tool);
      if (parts === undefined) {
        throw new SyntaxError(`'${line.trim()}' comes before any tool heading`);
      }
      if (name !== 'input' && name !== 'output') {
        throw new SyntaxError(
          `A tool's parts are 'Input' and 'Output', not '${line.trim()}'`
        );
      }
      if (parts[name] !== undefined) {
        throw new SyntaxError(`The tool '${tool}' has more than one ${name}`);
      }
      current = { name, rows: (parts[name] = []), table: 'before' };
      continue;
    }
    if (current === undefined) continue;
    const text = line.trim();
    if (text === '') {
      if (current.table === 'in') current.table = 'after';
      continue;
    }
    // Markdown lets rows leave out their outer pipes, so a table starts at
    // its header row, found by the separator under it, and runs to a blank
    // line.
    if (current.table === 'in') {
      current.rows.push(line);
      continue;
    }
    const starts =
      text.startsWith('|') ||
      (text.includes('|') && isSeparatorRow(lines[index + 1]));
    if (!starts) continue;
    if (current.table === 'after') {
      throw new SyntaxError(
        `The ${current.name} of '${tool}' has more than one table`
      );
    }
    current.table = 'in';
    current.rows.push(line);
  }

  const contracts = new Map<string, ToolContract>();
  for (const [name, parts] of tools) {
    for (const [part, rows] of Object.entries(parts)) {
      if (rows.length === 0) {
        throw new SyntaxError(`The ${part} of '${name}' has no table`);
      }
    }
    contracts.set(name, {
      tool: name,
      ...(parts.input && {
        input: fromTable(name, parts.input.join('\n'), vocabulary),
      }),
      ...(parts.output && {
        output: fromTable('result', parts.output.join('\n'), vocabulary),
      }),
    });
  }
  return contracts;
}
