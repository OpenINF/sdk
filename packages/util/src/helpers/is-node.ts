// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * Whether the current runtime is Node.js, determined once at import time.
 *
 * Guarded rather than reading `process.versions.node` directly, so that
 * bundling this package for a non-Node target yields `false` instead of a
 * `ReferenceError` for the missing `process` global.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @example
 * ```ts
 * import { isNode } from '@openinf/util';
 *
 * if (isNode) {
 *   console.log(`Running on Node.js ${process.versions.node}`);
 * }
 * ```
 */
export const isNode: boolean =
  typeof process !== 'undefined' && Boolean(process.versions?.node);
