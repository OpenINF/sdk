// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { _hasMethod, _tagTester } from '@openinf/util-core';

/**
 * Creates a check for an opaque built-in by its tag and the methods it has. No
 * method is called, since that would use the value up or change it.
 * @private
 * @param tag The built-in's tag.
 * @param methods The methods every one of them has.
 * @returns The check.
 */
export function _methodCheck(
  tag: string,
  methods: readonly PropertyKey[]
): (value: unknown) => boolean {
  return _tagTester(
    tag,
    (value) =>
      typeof value === 'object' &&
      methods.every((key) => _hasMethod(value, key))
  );
}
