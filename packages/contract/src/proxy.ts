// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import type { Readable, Writable } from 'node:stream';

import type { ToolContract } from './tool-contracts';
import { guardArguments, guardResult } from './tool-guard';
import type { CallRecord, GuardDecision } from './tool-guard';

/**
 * How to run a contract proxy in front of an MCP server.
 * @category Testing and Comparison Operations
 */
export interface ProxyOptions {
  /** The contracts, keyed by tool name. Tools not named pass unchecked. */
  readonly contracts: ReadonlyMap<string, ToolContract>;
  /** The command that starts the MCP server, over stdio. */
  readonly command: string;
  /** Its arguments. */
  readonly args?: readonly string[];
  /** Where the agent's messages come from. Defaults to `process.stdin`. */
  readonly input?: Readable;
  /** Where the agent's messages go. Defaults to `process.stdout`. */
  readonly output?: Writable;
  /**
   * Called once for every tool call, when it ends. A call the server never
   * answers ends when the server stops. If this throws, the proxy says so on
   * stderr and carries on, so the agent still gets its reply.
   */
  readonly onCall?: (record: CallRecord) => void;
}

type Message = Record<string, unknown>;

function parse(line: string): Message | undefined {
  try {
    const value: unknown = JSON.parse(line);
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Message)
      : undefined;
  } catch {
    return undefined;
  }
}

function errorResult(decision: GuardDecision): Message {
  return {
    content: [{ type: 'text', text: decision.message ?? '' }],
    isError: true,
  };
}

/**
 * Runs an MCP server behind a proxy that holds every tool call to the tool's
 * contract. Arguments that break the input contract never reach the server:
 * the agent gets an error naming each broken rule instead. A result that
 * breaks the output contract never reaches the agent: it gets an error in its
 * place, telling it not to treat the call as a success. Every other message
 * passes through unchanged.
 *
 * Messages are JSON-RPC, one per line, as MCP's stdio transport sends them.
 * @param options What to run and what to hold it to.
 * @returns A promise of the server's exit code.
 * @category Testing and Comparison Operations
 */
export async function runProxy(options: ProxyOptions): Promise<number> {
  const input = options.input ?? process.stdin;
  const output = options.output ?? process.stdout;
  const server = spawn(options.command, [...(options.args ?? [])], {
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  const pending = new Map<string, { tool: string }>();
  const key = (id: unknown): string => JSON.stringify(id);

  const record = (tool: string, decision: GuardDecision): void => {
    try {
      options.onCall?.({
        at: new Date().toISOString(),
        tool,
        outcome: decision.outcome,
        problems: decision.problems,
      });
    } catch (error) {
      process.stderr.write(
        `Could not record a call to '${tool}': ${
          error instanceof Error ? error.message : String(error)
        }\n`
      );
    }
  };

  const fromAgent = createInterface({ input });
  fromAgent.on('line', (line) => {
    const message = parse(line);
    const params = message?.['params'];
    if (
      message?.['method'] !== 'tools/call' ||
      !Object.hasOwn(message, 'id') ||
      typeof params !== 'object' ||
      params === null
    ) {
      server.stdin.write(`${line}\n`);
      return;
    }
    const { name, arguments: args } = params as Message;
    const tool = String(name);
    const decision = guardArguments(options.contracts.get(tool), tool, args);
    if (decision.outcome !== 'ok') {
      record(tool, decision);
      const reply = {
        jsonrpc: '2.0',
        id: message['id'],
        result: errorResult(decision),
      };
      output.write(`${JSON.stringify(reply)}\n`);
      return;
    }
    pending.set(key(message['id']), { tool });
    server.stdin.write(`${line}\n`);
  });

  createInterface({ input: server.stdout }).on('line', (line) => {
    const message = parse(line);
    const call =
      message !== undefined &&
      !Object.hasOwn(message, 'method') &&
      Object.hasOwn(message, 'id')
        ? pending.get(key(message['id']))
        : undefined;
    if (message === undefined || call === undefined) {
      output.write(`${line}\n`);
      return;
    }
    pending.delete(key(message['id']));
    if (!Object.hasOwn(message, 'result')) {
      record(call.tool, {
        outcome: 'tool-error',
        problems: [`'${call.tool}' failed with a protocol error`],
      });
      output.write(`${line}\n`);
      return;
    }
    const decision = guardResult(
      options.contracts.get(call.tool),
      call.tool,
      message['result']
    );
    record(call.tool, decision);
    if (decision.outcome === 'output-rejected') {
      const reply = { ...message, result: errorResult(decision) };
      output.write(`${JSON.stringify(reply)}\n`);
    } else {
      output.write(`${line}\n`);
    }
  });

  input.on('end', () => server.stdin.end());
  return await new Promise((resolve) => {
    let finished = false;
    const finish = (code: number): void => {
      if (finished) return;
      finished = true;
      // A call the server took but never answered still ended, and failed:
      // the agent gets an error for it and the log gets a record, so a claim
      // of success cannot rest on a call that was never finished.
      for (const [id, call] of pending) {
        const decision: GuardDecision = {
          outcome: 'tool-error',
          problems: [`'${call.tool}' never answered; the server stopped`],
          message: `'${call.tool}' never answered; the server stopped. Do not treat this call as a success.`,
        };
        record(call.tool, decision);
        if (output.writable) {
          output.write(
            `${JSON.stringify({ jsonrpc: '2.0', id: JSON.parse(id) as unknown, result: errorResult(decision) })}\n`
          );
        }
      }
      pending.clear();
      fromAgent.close();
      resolve(code);
    };
    const failed = (where: string) => (error: Error) => {
      process.stderr.write(`The ${where} failed: ${error.message}\n`);
      server.kill();
      finish(1);
    };
    server.on('close', (code) => finish(code ?? 1));
    server.on('error', failed('server'));
    server.stdin.on('error', failed("server's input"));
    output.on('error', failed("agent's output"));
  });
}
