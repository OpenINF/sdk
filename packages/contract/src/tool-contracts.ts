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

const TOOL_HEADING = /^##\s+(?<tool>\S.*)$/;
const PART_HEADING = /^###\s+(?<part>\S.*)$/;

/**
 * Reads the contracts for a set of tools from one Markdown document, such as
 * a section of `AGENTS.md`. Each tool has a level-two heading with its name,
 * then an `Input` and an `Output` heading at level three, each over a table
 * of the kind {@link fromTable} reads. Input rows name the tool
 * (`refund.amount`) and output rows name the result (`result.refundId`).
 * Any other text is ignored.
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
 * part is not `Input` or `Output`, a part has no table, or a table does not
 * compile.
 * @category Testing and Comparison Operations
 */
export function fromToolTables(
  markdown: string,
  vocabulary: RuleVocabulary = defaultRuleVocabulary
): Map<string, ToolContract> {
  const tools = new Map<string, { input?: string[]; output?: string[] }>();
  let lines: string[] | undefined;
  let tool: string | undefined;

  for (const line of markdown.split(/\r?\n/u)) {
    const toolMatch = TOOL_HEADING.exec(line);
    if (toolMatch?.groups) {
      tool = unwrapCode(String(toolMatch.groups['tool']));
      if (tools.has(tool)) {
        throw new SyntaxError(`The tool '${tool}' is listed more than once`);
      }
      tools.set(tool, {});
      lines = undefined;
      continue;
    }
    const partMatch = PART_HEADING.exec(line);
    if (partMatch?.groups) {
      const part = String(partMatch.groups['part']).trim().toLowerCase();
      const parts = tool === undefined ? undefined : tools.get(tool);
      if (parts === undefined) {
        throw new SyntaxError(`'${line.trim()}' comes before any tool heading`);
      }
      if (part !== 'input' && part !== 'output') {
        throw new SyntaxError(
          `A tool's parts are 'Input' and 'Output', not '${line.trim()}'`
        );
      }
      if (parts[part] !== undefined) {
        throw new SyntaxError(`The tool '${tool}' has more than one ${part}`);
      }
      lines = parts[part] = [];
      continue;
    }
    if (lines !== undefined && line.trim().startsWith('|')) lines.push(line);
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
