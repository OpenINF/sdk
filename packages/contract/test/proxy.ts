// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { describe, it } from 'node:test';

import { fromToolTables } from '../src/index';
import type { CallRecord } from '../src/index';
import { runProxy } from '../src/proxy';

// A stand-in MCP server: it answers each tools/call by tool name, with an
// empty search result on the first call and a good one after, and records
// every call it was sent so a test can see what reached it.
const SERVER = `
const rl = require('node:readline').createInterface({ input: process.stdin });
let searches = 0;
rl.on('line', (line) => {
  const m = JSON.parse(line);
  const reply = (result) =>
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: m.id, result }) + '\\n');
  if (m.method === 'initialize') return reply({ serverInfo: { name: 'fake' } });
  if (m.method !== 'tools/call') return;
  const { name, arguments: args } = m.params;
  if (name === 'search') {
    searches += 1;
    const items = searches === 1 ? [] : ['r1'];
    return reply({ content: [{ type: 'text', text: JSON.stringify({ items }) }] });
  }
  if (name === 'refund') {
    return reply({ content: [{ type: 'text', text: JSON.stringify({ refunded: args.amount }) }] });
  }
  reply({ isError: true, content: [{ type: 'text', text: 'no such tool' }] });
});
`;

const CONTRACTS = fromToolTables(
  [
    '## search',
    '### Output',
    '| Value | Rule |',
    '| --- | --- |',
    '| result.items | non-empty array |',
    '## refund',
    '### Input',
    '| Value | Rule |',
    '| --- | --- |',
    '| refund.amount | safe integer, positive |',
  ].join('\n')
);

async function session(messages: object[]) {
  const calls: CallRecord[] = [];
  const { replies } = await sessionWith(
    (record) => calls.push(record),
    messages
  );
  return { calls, replies };
}

async function sessionWith(
  onCall: (record: CallRecord) => void,
  messages: object[]
) {
  const input = new PassThrough();
  const output = new PassThrough();
  const replies: Record<string, unknown>[] = [];
  let buffer = '';
  output.on('data', (chunk: Buffer) => {
    buffer += chunk.toString('utf8');
    let end = buffer.indexOf('\n');
    while (end !== -1) {
      replies.push(JSON.parse(buffer.slice(0, end)) as Record<string, unknown>);
      buffer = buffer.slice(end + 1);
      end = buffer.indexOf('\n');
    }
  });
  const done = runProxy({
    contracts: CONTRACTS,
    command: process.execPath,
    args: ['-e', SERVER],
    input,
    output,
    onCall,
  });
  let settled = false;
  void done.finally(() => {
    settled = true;
  });
  for (const message of messages) input.write(`${JSON.stringify(message)}\n`);
  // Every request gets exactly one reply; wait for them before closing.
  const deadline = Date.now() + 10_000;
  try {
    while (replies.length < messages.length) {
      assert.ok(
        !settled,
        `The proxy stopped after ${replies.length} of ${messages.length} replies`
      );
      assert.ok(
        Date.now() < deadline,
        `Only ${replies.length} of ${messages.length} replies arrived`
      );
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  } finally {
    input.end();
  }
  assert.equal(await done, 0);
  output.end();
  // Exactly one reply each: a request the proxy answered itself must not also
  // have reached the server, whose answer would arrive as a second reply.
  assert.equal(replies.length, messages.length);
  return { replies };
}

const call = (id: number, name: string, args: object) => ({
  jsonrpc: '2.0',
  id,
  method: 'tools/call',
  params: { name, arguments: args },
});

describe('runProxy', () => {
  it('passes other messages through untouched', async () => {
    const { replies, calls } = await session([
      { jsonrpc: '2.0', id: 0, method: 'initialize', params: {} },
    ]);
    assert.deepStrictEqual(replies, [
      { jsonrpc: '2.0', id: 0, result: { serverInfo: { name: 'fake' } } },
    ]);
    assert.deepStrictEqual(calls, []);
  });

  it('answers bad arguments itself, without running the tool', async () => {
    const { replies, calls } = await session([
      call(1, 'refund', { amount: -5 }),
    ]);
    const result = replies[0]?.['result'] as Record<string, unknown>;
    assert.equal(result['isError'], true);
    assert.match(
      JSON.stringify(result),
      /refund.amount must be a safe integer and be a positive number, but got -5/
    );
    assert.deepStrictEqual(
      calls.map((c) => c.outcome),
      ['input-rejected']
    );
  });

  it('withholds a broken result, then lets the retry through', async () => {
    const { replies, calls } = await session([
      call(1, 'search', { query: 'refund policy' }),
      call(2, 'search', { query: 'refund policy' }),
    ]);
    const first = replies.find((r) => r['id'] === 1)?.['result'];
    const second = replies.find((r) => r['id'] === 2)?.['result'];
    assert.equal((first as Record<string, unknown>)['isError'], true);
    assert.match(
      JSON.stringify(first),
      /result.items must be a non-empty array/
    );
    assert.deepStrictEqual(second, {
      content: [{ type: 'text', text: '{"items":["r1"]}' }],
    });
    assert.deepStrictEqual(
      calls.map((c) => c.outcome),
      ['output-rejected', 'ok']
    );
  });

  it('fails a call the server never answers once the server stops', async () => {
    const input = new PassThrough();
    const output = new PassThrough();
    const calls: CallRecord[] = [];
    let text = '';
    output.on('data', (chunk: Buffer) => {
      text += chunk.toString('utf8');
    });
    const done = runProxy({
      contracts: CONTRACTS,
      command: process.execPath,
      // Takes the call, then exits without a word.
      args: ['-e', "process.stdin.once('data', () => process.exit(0))"],
      input,
      output,
      onCall: (record) => calls.push(record),
    });
    input.write(`${JSON.stringify(call(4, 'search', { query: 'x' }))}\n`);
    // The agent keeps its end open; the proxy must still finish.
    assert.equal(await done, 0);
    assert.deepStrictEqual(
      calls.map((c) => c.outcome),
      ['tool-error']
    );
    const reply = JSON.parse(text.trim()) as Record<string, unknown>;
    assert.equal(reply['id'], 4);
    assert.equal((reply['result'] as Record<string, unknown>)['isError'], true);
  });

  it('carries on when the log cannot be written', async (t) => {
    t.mock.method(process.stderr, 'write', () => true);
    const { replies } = await sessionWith(() => {
      throw new Error('disk full');
    }, [call(5, 'refund', { amount: 5 })]);
    assert.equal(replies.length, 1);
  });

  it("records a tool's own error and passes it on", async () => {
    const { replies, calls } = await session([call(3, 'missing', {})]);
    assert.equal(
      (replies[0]?.['result'] as Record<string, unknown>)['isError'],
      true
    );
    assert.deepStrictEqual(calls[0]?.problems, [
      "'missing' reported an error: no such tool",
    ]);
  });
});
