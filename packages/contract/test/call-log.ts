// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { readCallLog, SESSION_END, SESSION_START } from '../src/call-log';

const CALL = {
  at: '2026-12-29T00:00:00.000Z',
  tool: 'search',
  outcome: 'ok',
  problems: [],
};
const log = (...values: object[]) =>
  values.map((value) => `${JSON.stringify(value)}\n`).join('');

describe('readCallLog', () => {
  it('reads the calls of a whole session', () => {
    const { records, incomplete } = readCallLog(
      log(SESSION_START, CALL, CALL, SESSION_END)
    );
    assert.equal(records.length, 2);
    assert.equal(incomplete, undefined);
  });

  it('reads a session with no calls as whole', () => {
    assert.equal(
      readCallLog(log(SESSION_START, SESSION_END)).incomplete,
      undefined
    );
  });

  for (const [why, text] of [
    ['an empty log', ''],
    ['a session that never ended', log(SESSION_START, CALL)],
    [
      'a later session that never ended',
      log(SESSION_START, CALL, SESSION_END, SESSION_START),
    ],
    ['a call outside any session', log(CALL)],
    ['an end without a start', log(SESSION_START, SESSION_END, SESSION_END)],
  ] as const) {
    it(`marks ${why} as incomplete`, () => {
      assert.notEqual(readCallLog(text).incomplete, undefined);
    });
  }
});
