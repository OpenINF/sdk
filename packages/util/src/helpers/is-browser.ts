// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

/**
 * Whether this runs in the page of a web browser, determined once at import
 * time. A worker has no page, so it is `false` there, and `true` under a
 * simulated one such as jsdom.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @example
 * ```ts
 * import { isBrowser } from '@openinf/util';
 *
 * if (isBrowser) {
 *   console.log('There is a page to work on.');
 * }
 * ```
 */
export const isBrowser: boolean =
  (globalThis as { window?: { document?: unknown } }).window?.document != null;
