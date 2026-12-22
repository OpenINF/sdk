// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Groups the digits of an integer. Anything else is returned as it came: a
// fraction, or the `1e+21` that `String` gives for a number of that size.
export function _addNumericalSeparator(val: string): string {
  if (!/^-?\d+$/.test(val)) return val;
  let res = '';
  let i = val.length;
  const start = val.startsWith('-') ? 1 : 0;
  for (; i >= start + 4; i -= 3) {
    res = `_${val.slice(i - 3, i)}${res}`;
  }
  return `${val.slice(0, i)}${res}`;
}
