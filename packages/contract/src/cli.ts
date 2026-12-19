#!/usr/bin/env node
// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import { appendFileSync, readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { readCallLog, SESSION_END, SESSION_START } from './call-log';
import { runProxy } from './proxy';
import { fromToolTables } from './tool-contracts';
import { checkSuccessClaim, summarizeCalls } from './tool-guard';
import type { CallRecord } from './tool-guard';

const line = (value: object): string => `${JSON.stringify(value)}\n`;

const USAGE = `Usage:
  openinf-contract-proxy serve --contracts <file.md> [--log <calls.jsonl>] -- <server command> [args...]
      Run an MCP server over stdio behind contract checks.
  openinf-contract-proxy report <calls.jsonl> [--claim-success]
      Sum up a log, and with --claim-success, exit 2 if it does not support
      a claim that the session succeeded.`;

async function serve(argv: string[]): Promise<number> {
  const split = argv.indexOf('--');
  if (split === -1 || split === argv.length - 1) {
    process.stderr.write(`${USAGE}\n`);
    return 64;
  }
  const { values } = parseArgs({
    args: argv.slice(0, split),
    options: { contracts: { type: 'string' }, log: { type: 'string' } },
  });
  if (values.contracts === undefined) {
    process.stderr.write(`${USAGE}\n`);
    return 64;
  }
  const contracts = fromToolTables(readFileSync(values.contracts, 'utf8'));
  const log = values.log;
  // Written now, so a bad path fails before the session starts, and a session
  // with no tool calls still leaves a log for `report` to read.
  if (log !== undefined) appendFileSync(log, line(SESSION_START));
  // A call that could not be written must not let `report` vouch for the
  // session, so the end line, which `report` needs, is then left out.
  const writes = { failed: false };
  const [command = '', ...args] = argv.slice(split + 1);
  const code = await runProxy({
    contracts,
    command,
    args,
    ...(log !== undefined && {
      onCall: (record: CallRecord) => {
        try {
          appendFileSync(log, line(record));
        } catch (error) {
          writes.failed = true;
          throw error;
        }
      },
    }),
  });
  if (log !== undefined && !writes.failed)
    appendFileSync(log, line(SESSION_END));
  return code;
}

function report(argv: string[]): number {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { 'claim-success': { type: 'boolean' } },
  });
  const [file] = positionals;
  if (file === undefined) {
    process.stderr.write(`${USAGE}\n`);
    return 64;
  }
  const { records, incomplete } = readCallLog(readFileSync(file, 'utf8'));
  const summary = summarizeCalls(records);
  const { outcomes } = summary;
  process.stdout.write(
    `${summary.calls} call(s): ${outcomes.ok} ok, ` +
      `${outcomes['input-rejected']} rejected before running, ` +
      `${outcomes['output-rejected']} with a result withheld, ` +
      `${outcomes['tool-error']} tool error(s).\n`
  );
  const claim = checkSuccessClaim(summary);
  if (incomplete === undefined || !claim.supported) {
    process.stdout.write(`${claim.reason}\n`);
  }
  if (incomplete !== undefined) {
    process.stdout.write(
      `A claim of success is not supported: ${incomplete}, so the log may be missing calls.\n`
    );
  }
  const supported = claim.supported && incomplete === undefined;
  return values['claim-success'] === true && !supported ? 2 : 0;
}

async function main(): Promise<number> {
  const [command, ...rest] = process.argv.slice(2);
  if (command === 'serve') return serve(rest);
  if (command === 'report') return report(rest);
  process.stderr.write(`${USAGE}\n`);
  return 64;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    process.stderr.write(
      `${error instanceof Error ? error.message : String(error)}\n`
    );
    process.exitCode = 1;
  }
);
