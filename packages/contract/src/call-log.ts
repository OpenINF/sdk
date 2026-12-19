// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import type { CallRecord } from './tool-guard';

/** The line `serve` writes before a session's first call. */
export const SESSION_START = { session: 'start' } as const;

/**
 * The line `serve` writes after a session's last call, only when every call
 * was written. A log without it cannot show that its calls are all there.
 */
export const SESSION_END = { session: 'end' } as const;

/** What a log holds, and whether it can be trusted to hold every call. */
export interface CallLog {
  readonly records: readonly CallRecord[];
  /** Why the log may be missing calls, or `undefined` when it is whole. */
  readonly incomplete: string | undefined;
}

/**
 * Reads a log that `serve` wrote, one JSON value per line.
 * @param text The log.
 * @returns The calls, and whether the log is whole.
 */
export function readCallLog(text: string): CallLog {
  const records: CallRecord[] = [];
  let sessions = 0;
  let open = false;
  let incomplete: string | undefined;
  const flag = (reason: string): void => {
    incomplete ??= reason;
  };

  for (const line of text.split('\n')) {
    if (line.trim() === '') continue;
    const value = JSON.parse(line) as Record<string, unknown>;
    if (value['session'] === SESSION_START.session) {
      if (open) flag('a session ended without writing all of its calls');
      open = true;
      sessions += 1;
    } else if (value['session'] === SESSION_END.session) {
      if (!open) flag('the log has a session end without its start');
      open = false;
    } else {
      if (!open) flag('the log has a call outside any session');
      records.push(value as unknown as CallRecord);
    }
  }
  if (open) flag('a session ended without writing all of its calls');
  if (sessions === 0) flag('the log has no session in it');
  return { records, incomplete };
}
