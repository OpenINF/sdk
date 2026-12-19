#!/usr/bin/env node
// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import { appendFileSync, readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { runProxy } from './proxy';
import { fromToolTables } from './tool-contracts';
import { checkSuccessClaim, summarizeCalls } from './tool-guard';
import type { CallRecord } from './tool-guard';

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
  // Made now, so a bad path fails before the session starts, and a session
  // with no tool calls still leaves a log for `report` to read.
  if (log !== undefined) appendFileSync(log, '');
  const [command = '', ...args] = argv.slice(split + 1);
  return runProxy({
    contracts,
    command,
    args,
    ...(log !== undefined && {
      onCall: (record: CallRecord) => {
        appendFileSync(log, `${JSON.stringify(record)}\n`);
      },
    }),
  });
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
  const records = readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as CallRecord);
  const summary = summarizeCalls(records);
  const { outcomes } = summary;
  process.stdout.write(
    `${summary.calls} call(s): ${outcomes.ok} ok, ` +
      `${outcomes['input-rejected']} rejected before running, ` +
      `${outcomes['output-rejected']} with a result withheld, ` +
      `${outcomes['tool-error']} tool error(s).\n`
  );
  const claim = checkSuccessClaim(summary);
  process.stdout.write(`${claim.reason}\n`);
  return values['claim-success'] === true && !claim.supported ? 2 : 0;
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
