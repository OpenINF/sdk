// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  checkSuccessClaim,
  fromToolTables,
  guardArguments,
  guardResult,
  summarizeCalls,
} from '../src/index';
import type { CallRecord } from '../src/index';

const TOOLS = [
  '# Tools',
  '',
  '## search',
  '',
  '### Input',
  '',
  '| Value | Rule |',
  '| --- | --- |',
  '| search.query | non-empty string |',
  '',
  '### Output',
  '',
  '| Value | Rule |',
  '| --- | --- |',
  '| result.items | non-empty array |',
  '',
  '## refund',
  '',
  '### Input',
  '',
  '| Value | Rule |',
  '| --- | --- |',
  '| refund.amount | safe integer, positive |',
].join('\n');

const tools = fromToolTables(TOOLS);
const text = (value: unknown) => ({
  content: [{ type: 'text', text: JSON.stringify(value) }],
});

describe('fromToolTables', () => {
  it('reads an input and an output contract per tool', () => {
    assert.deepStrictEqual(tools.get('search')?.input?.describe(), [
      'search.query must be a non-empty string',
    ]);
    assert.deepStrictEqual(tools.get('search')?.output?.describe(), [
      'result.items must be a non-empty array',
    ]);
    assert.equal(tools.get('refund')?.output, undefined);
  });

  it('reads CRLF line endings and tool names written as code', () => {
    const crlf = fromToolTables(
      '## `search`\r\n### Output\r\n| Value | Rule |\r\n|---|---|\r\n| result.items | non-empty array |\r\n'
    );
    assert.deepStrictEqual([...crlf.keys()], ['search']);
    assert.deepStrictEqual(crlf.get('search')?.output?.describe(), [
      'result.items must be a non-empty array',
    ]);
  });

  it('reads headings with closing hashes, and keeps hashes in a name', () => {
    const closed = fromToolTables(
      [
        '## search ##',
        '### Output ###',
        '| Value | Rule |',
        '| --- | --- |',
        '| result.items | non-empty array |',
        '## C#',
      ].join('\n')
    );
    assert.deepStrictEqual([...closed.keys()], ['search', 'C#']);
    assert.deepStrictEqual(closed.get('search')?.output?.describe(), [
      'result.items must be a non-empty array',
    ]);
  });

  it('ignores headings and tables in fenced code', () => {
    const fenced = fromToolTables(
      [
        '## search',
        '### Output',
        '| Value | Rule |',
        '| --- | --- |',
        '| result.items | non-empty array |',
        '',
        '````md',
        '## search',
        '### Input',
        '```',
        '| Value | Rule |',
        '| --- | --- |',
        '| search.query | string |',
        '````',
        '~~~',
        '## example',
        '~~~',
      ].join('\n')
    );
    assert.deepStrictEqual([...fenced.keys()], ['search']);
    assert.equal(fenced.get('search')?.input, undefined);
  });

  it('reads rows written without outer pipes', () => {
    const bare = fromToolTables(
      [
        '## a',
        '### Input',
        '| Value | Rule |',
        '| --- | --- |',
        '| a.x | string |',
        'a.y | string',
        '### Output',
        'Value | Rule',
        '--- | ---',
        'result.z | string',
        '',
        'Text after the table.',
      ].join('\n')
    );
    assert.deepStrictEqual(bare.get('a')?.input?.describe(), [
      'a.x must be a string',
      'a.y must be a string',
    ]);
    assert.deepStrictEqual(bare.get('a')?.output?.describe(), [
      'result.z must be a string',
    ]);
  });

  for (const [why, markdown] of [
    [
      'a repeated tool',
      '## a\n### Input\n| Value | Rule |\n|---|---|\n| a.x | string |\n## a',
    ],
    [
      'a part before any tool',
      '### Input\n| Value | Rule |\n|---|---|\n| a.x | string |',
    ],
    [
      'an unknown part',
      '## a\n### Effects\n| Value | Rule |\n|---|---|\n| a.x | string |',
    ],
    ['a part without a table', '## a\n### Output\nNothing here.'],
    [
      'a repeated part',
      '## a\n### Input\n| Value | Rule |\n|---|---|\n| a.x | string |\n### Input',
    ],
    ['a tool heading without a name', '## ##'],
    [
      'a second table in one part',
      '## a\n### Input\n| Value | Rule |\n|---|---|\n| a.x | string |\n\n| Value | Rule |\n|---|---|\n| a.y | string |',
    ],
  ] as const) {
    it(`refuses ${why}`, () => {
      assert.throws(() => fromToolTables(markdown), SyntaxError);
    });
  }
});

describe('guardArguments', () => {
  it('lets good arguments through', () => {
    assert.equal(
      guardArguments(tools.get('refund'), 'refund', { amount: 12 }).outcome,
      'ok'
    );
  });

  it('rejects bad arguments with a message the agent can act on', () => {
    const decision = guardArguments(tools.get('refund'), 'refund', {
      amount: 49.99,
    });
    assert.equal(decision.outcome, 'input-rejected');
    assert.deepStrictEqual(decision.problems, [
      'refund.amount must be a safe integer and be a positive number',
    ]);
    assert.match(
      decision.message ?? '',
      /refund\.amount must be a safe integer and be a positive number, but got 49\.99\./
    );
  });

  it('passes tools without contracts unchecked', () => {
    assert.equal(guardArguments(undefined, 'other', 42).outcome, 'ok');
  });
});

describe('guardResult', () => {
  it('accepts a result that keeps its contract', () => {
    const decision = guardResult(
      tools.get('search'),
      'search',
      text({ items: ['a'] })
    );
    assert.equal(decision.outcome, 'ok');
  });

  it('reads structuredContent when the tool sends it', () => {
    const decision = guardResult(tools.get('search'), 'search', {
      content: [],
      structuredContent: { items: [] },
    });
    assert.equal(decision.outcome, 'output-rejected');
  });

  it('withholds an empty result and says not to trust the call', () => {
    const decision = guardResult(
      tools.get('search'),
      'search',
      text({ items: [] })
    );
    assert.equal(decision.outcome, 'output-rejected');
    assert.match(
      decision.message ?? '',
      /result\.items must be a non-empty array, but got an empty array\./
    );
    assert.match(decision.message ?? '', /Do not treat this call as a success/);
  });

  it('withholds a result with nothing to check', () => {
    const decision = guardResult(tools.get('search'), 'search', {
      content: [{ type: 'text', text: 'all done!' }],
    });
    assert.equal(decision.outcome, 'output-rejected');
    assert.deepStrictEqual(decision.problems, [
      "'search' sent back no structured result to check",
    ]);
  });

  it("records a tool's own error by its first line", () => {
    const decision = guardResult(tools.get('search'), 'search', {
      isError: true,
      content: [{ type: 'text', text: 'index offline\nstack...' }],
    });
    assert.deepStrictEqual(decision, {
      outcome: 'tool-error',
      problems: ["'search' reported an error: index offline"],
    });
  });
});

describe('the success claim', () => {
  const at = '2026-12-20T00:00:00.000Z';
  const call = (tool: string, outcome: CallRecord['outcome']): CallRecord => ({
    at,
    tool,
    outcome,
    problems: outcome === 'ok' ? [] : [`${tool} broke`],
  });

  it('holds when every failure was made good later', () => {
    const summary = summarizeCalls([
      call('search', 'output-rejected'),
      call('search', 'ok'),
      call('refund', 'ok'),
    ]);
    assert.equal(summary.outcomes['output-rejected'], 1);
    assert.deepStrictEqual(summary.unresolved, []);
    assert.equal(checkSuccessClaim(summary).supported, true);
  });

  it('fails when a tool last failed, and says which', () => {
    const claim = checkSuccessClaim(
      summarizeCalls([call('search', 'ok'), call('refund', 'input-rejected')])
    );
    assert.equal(claim.supported, false);
    assert.match(claim.reason, /- refund: input-rejected: refund broke/);
  });
});
