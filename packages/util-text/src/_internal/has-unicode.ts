// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
//
// Adapted from the `has-unicode` package (ISC), by Rebecca Turner
// <https://github.com/iarna/has-unicode>.

/** Matches locale charsets that denote UTF-8, e.g. `en_US.UTF-8`. */
const UTF8_CHARSET = /UTF-?8$/i;

export function hasUnicode(): boolean {
  // Every browser console shows Unicode, but has no locale that says so. The
  // version tells a real `process` from the one a bundler may put in.
  if (typeof process === 'undefined' || !process.versions?.node) return true;

  // A Windows console may use a local code page, and finding out which takes a
  // Win32 system call or a run of `chcp`.
  if (process.platform === 'win32') return false;

  const env = process.env;
  // Deliberately `||`, not `??`: an empty `LC_ALL` must fall through to
  // `LC_CTYPE`/`LANG` rather than being treated as a set-but-empty charset.
  const ctype = env['LC_ALL'] || env['LC_CTYPE'] || env['LANG'];
  return UTF8_CHARSET.test(String(ctype));
}
