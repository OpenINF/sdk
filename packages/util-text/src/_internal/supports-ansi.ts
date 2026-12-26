// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
//
// Ported to TypeScript from the `supports-ansi` package (MIT), by
// Qingrong Ke <https://github.com/keqingrong/supports-ansi>, to drop an
// unmaintained runtime dependency. Two deliberate changes from the original:
//
//  1. This exports a *function*. The original evaluated detection once at
//     import time and exported the resulting boolean, which meant the answer
//     was frozen before a caller could change `TERM`/`ConEmuANSI` and which
//     made the module do environment work merely by being imported.
//  2. MinGW/MSYS2 is detected via the `MSYSTEM` environment variable those
//     shells set, rather than by invoking `uname` through the original's
//     `is-mingw` dependency. That removes a synchronous subprocess launch
//     from what should be a cheap string helper.

import { _hostModule } from '@openinf/util-core';

/**
 * Terminal types known to understand ANSI/VT100 escape sequences, matched
 * against `TERM`.
 */
const ansiTermPattern = new RegExp(
  [
    '^xterm', // xterm, PuTTY, Mintty
    '^rxvt', // RXVT
    '^eterm', // Eterm
    '^screen', // GNU screen, tmux
    '^tmux', // tmux
    '^vt100',
    '^vt102',
    '^vt220',
    '^vt320', // DEC VT series
    'ansi',
    'cygwin', // Cygwin, MinGW
    'linux', // Linux console
    'konsole', // Konsole
    'bvterm', // Bitvise SSH Client
  ].join('|'),
  'i'
);

/** The lowest Windows 10 build with native ANSI escape sequence support. */
const WIN10_ANSI_BUILD = 14_393;

/**
 * Detects whether Windows supports ANSI escape sequences natively, which it
 * does from Windows 10 build 14393 ("Anniversary Update") onward.
 * @param release The OS release string, as returned by `os.release()`.
 * @returns `true` if the release supports ANSI escapes; else, `false`.
 */
function windowsSupportsAnsi(release: string): boolean {
  const [major = '', , build = ''] = release.split('.');
  return (
    Number.parseInt(major, 10) >= 10 &&
    Number.parseInt(build, 10) >= WIN10_ANSI_BUILD
  );
}

/**
 * Detects whether the browser is built on Chromium, whose console is the only
 * one that styles ANSI escapes. Firefox and Safari print them as they are.
 *
 * It goes by the user agent string because `navigator.userAgentData` is missing
 * from a page served over plain HTTP. Chrome on iOS runs on Safari's engine and
 * calls itself `CriOS`, so it does not match.
 * @returns `true` if the browser is built on Chromium; else, `false`.
 */
function isChromium(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    /\b(?:Chrome|Chromium)\//.test(navigator.userAgent)
  );
}

/**
 * Detects whether the current terminal or browser console supports ANSI escape
 * sequences.
 *
 * In a terminal, returns `false` when stdout is not a TTY, so colorizing
 * helpers degrade to plain text when their output is piped or redirected.
 * @returns `true` if ANSI escape sequences are supported; else, `false`.
 */
export function supportsAnsi(): boolean {
  // Node.js has a `navigator` too, and a bundler may put in a `process`, so
  // only the version tells a terminal from a browser.
  if (typeof process === 'undefined' || !process.versions?.node) {
    return isChromium();
  }

  // NOTE: `process.stdout.isTTY` is always undefined on Cygwin.
  // See https://github.com/nodejs/node/issues/3006
  if (!process.stdout?.isTTY) return false;

  const env = process.env;

  if (process.platform === 'win32') {
    const release = _hostModule<{ release(): string }>('node:os')?.['release'];
    if (windowsSupportsAnsi(release?.() ?? '')) return true;

    // MSYS2/MinGW shells (Mintty) set MSYSTEM, e.g. `MINGW64` or `MSYS`.
    if (env['MSYSTEM']) return true;
  }

  const term = env['TERM'];
  if (term && term !== 'dumb' && ansiTermPattern.test(term)) return true;

  // ConEmu (build 120520d+) processes ANSI X3.64 when ConEmuANSI is "ON".
  // See https://conemu.github.io/en/AnsiEscapeCodes.html
  if ((env['ConEmuANSI'] ?? '').toLowerCase() === 'on') return true;

  // ANSICON provides a subset of ANSI escapes for Windows console programs.
  // See https://github.com/adoxa/ansicon/blob/master/ANSI.c
  if (env['ANSICON']) return true;

  return false;
}
