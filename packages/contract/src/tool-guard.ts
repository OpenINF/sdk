// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { ContractViolation } from './contract';
import type { ToolContract } from './tool-contracts';

/**
 * How one tool call ended, as the guard saw it:
 * - `ok`: the arguments and the result kept their contracts.
 * - `input-rejected`: the arguments broke the input contract, so the tool
 *   was never run.
 * - `output-rejected`: the tool ran, but its result broke the output
 *   contract, so the agent got an error in its place.
 * - `tool-error`: the tool itself reported an error.
 * @category Testing and Comparison Operations
 */
export type CallOutcome =
  'ok' | 'input-rejected' | 'output-rejected' | 'tool-error';

/**
 * One tool call, as recorded by the guard. It names the rules that broke but
 * not the values involved, so a log of records can be kept and shared. A
 * tool's own error is kept as the first line of its message.
 * @category Testing and Comparison Operations
 */
export interface CallRecord {
  /** When the call ended, as an ISO 8601 timestamp. */
  readonly at: string;
  /** The tool's name. */
  readonly tool: string;
  /** How the call ended. */
  readonly outcome: CallOutcome;
  /** Each rule that broke, as a sentence, or the tool's own error. */
  readonly problems: readonly string[];
}

/**
 * What the guard decided about one side of a call.
 * @category Testing and Comparison Operations
 */
export interface GuardDecision {
  /** How the call ended, or `ok` for arguments that may go ahead. */
  readonly outcome: CallOutcome;
  /** Each rule that broke, without the values involved. */
  readonly problems: readonly string[];
  /**
   * For a call the agent must not rely on, the message to send it instead,
   * which names each broken rule and what the agent sent or got.
   */
  readonly message?: string;
}

const MAX_SHOWN = 60;

function shown(received: unknown): string {
  if (received === undefined) return 'nothing';
  if (received === null) return 'null';
  if (Array.isArray(received)) {
    return received.length === 0 ? 'an empty array' : 'an array';
  }
  if (typeof received === 'object') return 'an object';
  if (typeof received === 'function') return 'a function';
  let text: string;
  if (typeof received === 'bigint') text = `${received}n`;
  else if (typeof received === 'symbol') text = received.toString();
  else if (typeof received === 'string') text = JSON.stringify(received);
  else if (typeof received === 'number') text = String(received);
  else text = received === true ? 'true' : 'false';
  return text.length > MAX_SHOWN ? `${text.slice(0, MAX_SHOWN)}…` : text;
}

function lines(violations: readonly ContractViolation[]): string {
  return violations
    .map((v) => `- ${v.message}, but got ${shown(v.received)}.`)
    .join('\n');
}

/**
 * Checks a call's arguments before the tool runs.
 * @param tool The tool's contracts, if it has any.
 * @param name The tool's name.
 * @param args The arguments the agent sent.
 * @returns `ok`, or `input-rejected` with the message to send the agent.
 * @category Testing and Comparison Operations
 */
export function guardArguments(
  tool: ToolContract | undefined,
  name: string,
  args: unknown
): GuardDecision {
  const result = tool?.input?.check(args ?? {});
  if (result === undefined || result.ok) return { outcome: 'ok', problems: [] };
  return {
    outcome: 'input-rejected',
    problems: result.violations.map((v) => v.message),
    message:
      `The call to '${name}' was not run, because its arguments broke the ` +
      `tool's contract:\n${lines(result.violations)}\n` +
      'Fix the arguments and call the tool again.',
  };
}

// MCP gives a result as `structuredContent` when the tool declares an output
// schema, and as content blocks otherwise. A single text block holding JSON
// is the common way to return an object without one.
function dataOf(result: Record<string, unknown>): unknown {
  if (Object.hasOwn(result, 'structuredContent')) {
    return result['structuredContent'];
  }
  const content = result['content'];
  if (!Array.isArray(content) || content.length !== 1) return undefined;
  const [block] = content as unknown[];
  if (typeof block !== 'object' || block === null) return undefined;
  const { type, text } = block as Record<string, unknown>;
  if (type !== 'text' || typeof text !== 'string') return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

// A tool's own error message, kept short: it goes into the log.
function firstText(result: Record<string, unknown>): string | undefined {
  const content = result['content'];
  if (!Array.isArray(content)) return undefined;
  for (const block of content as unknown[]) {
    if (typeof block !== 'object' || block === null) continue;
    const { type, text } = block as Record<string, unknown>;
    if (type === 'text' && typeof text === 'string' && text.trim() !== '') {
      const line = text.trim().split('\n')[0] ?? '';
      return line.length > 200 ? `${line.slice(0, 200)}…` : line;
    }
  }
  return undefined;
}

/**
 * Checks what a tool sent back before the agent sees it.
 * @param tool The tool's contracts, if it has any.
 * @param name The tool's name.
 * @param result The `result` of an MCP `tools/call` response.
 * @returns `ok`, `tool-error` when the tool reported one itself, or
 * `output-rejected` with the message to send the agent in place of the
 * result.
 * @category Testing and Comparison Operations
 */
export function guardResult(
  tool: ToolContract | undefined,
  name: string,
  result: unknown
): GuardDecision {
  const record =
    typeof result === 'object' && result !== null
      ? (result as Record<string, unknown>)
      : {};
  if (record['isError'] === true) {
    const text = firstText(record);
    return {
      outcome: 'tool-error',
      problems: [
        text === undefined
          ? `'${name}' reported an error`
          : `'${name}' reported an error: ${text}`,
      ],
    };
  }
  if (tool?.output === undefined) return { outcome: 'ok', problems: [] };

  const data = dataOf(record);
  const checked = tool.output.check(data);
  if (checked.ok) return { outcome: 'ok', problems: [] };
  const problems =
    data === undefined
      ? [`'${name}' sent back no structured result to check`]
      : checked.violations.map((v) => v.message);
  const detail =
    data === undefined ? `- ${problems[0]}.` : lines(checked.violations);
  return {
    outcome: 'output-rejected',
    problems,
    message:
      `'${name}' answered, but its result broke the tool's contract, so it ` +
      `was withheld:\n${detail}\n` +
      'Do not treat this call as a success. Call the tool again, or report ' +
      'that this step failed.',
  };
}

/**
 * A summary of a session's tool calls.
 * @category Testing and Comparison Operations
 */
export interface CallSummary {
  /** How many calls there were. */
  readonly calls: number;
  /** How many calls ended each way. */
  readonly outcomes: Readonly<Record<CallOutcome, number>>;
  /**
   * For each tool whose last call did not end `ok`, that last call: a
   * failure the agent never recovered from.
   */
  readonly unresolved: readonly CallRecord[];
}

/**
 * Sums up a session's tool calls, and finds the failures that a later call to
 * the same tool did not make good.
 * @param records The calls, in the order they ended.
 * @returns The summary.
 * @category Testing and Comparison Operations
 */
export function summarizeCalls(records: readonly CallRecord[]): CallSummary {
  const outcomes: Record<CallOutcome, number> = {
    ok: 0,
    'input-rejected': 0,
    'output-rejected': 0,
    'tool-error': 0,
  };
  const last = new Map<string, CallRecord>();
  for (const record of records) {
    outcomes[record.outcome] += 1;
    last.set(record.tool, record);
  }
  return {
    calls: records.length,
    outcomes,
    unresolved: [...last.values()].filter((r) => r.outcome !== 'ok'),
  };
}

/**
 * Says whether a session's tool calls support an agent's claim that it
 * succeeded. The claim is unsupported when any tool's last call failed.
 * @param summary The session's summary, from {@link summarizeCalls}.
 * @returns Whether the claim holds, and why, in words.
 * @category Testing and Comparison Operations
 */
export function checkSuccessClaim(summary: CallSummary): {
  readonly supported: boolean;
  readonly reason: string;
} {
  const failed = summary.calls - summary.outcomes.ok;
  if (summary.unresolved.length === 0) {
    return {
      supported: true,
      reason:
        `${summary.calls} tool call(s); every tool's last call kept its ` +
        `contract${failed > 0 ? ` (${failed} earlier failure(s) recovered)` : ''}.`,
    };
  }
  const detail = summary.unresolved
    .map((r) => `- ${r.tool}: ${r.outcome}: ${r.problems.join('; ')}`)
    .join('\n');
  return {
    supported: false,
    reason:
      `A claim of success is not supported: ${summary.unresolved.length} ` +
      `tool(s) failed on their last call and were never retried with ` +
      `success.\n${detail}`,
  };
}
