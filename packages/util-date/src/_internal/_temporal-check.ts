// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _globals, _slotCheck } from '@openinf/util-core';

// Read by a quoted name, like the rest of `_globals`.
const temporal = _globals['Temporal'] as unknown as
  Record<string, { prototype: object } | undefined> | undefined;

/**
 * Creates a check for one of the classes of Temporal, finished for ES2027.
 * Every one of them keeps its own internal slots, and has a getter on its
 * prototype that throws without them, so one getter tells each class from the
 * others and from an impostor.
 * @private
 * @param name The class, without its `Temporal.` prefix.
 * @param key The getter.
 * @returns The check. Where the host has no Temporal, it says `false`.
 */
export function _temporalCheck(
  name: string,
  key: string
): (value: unknown) => boolean {
  return _slotCheck(temporal?.[name], key, 'get');
}
