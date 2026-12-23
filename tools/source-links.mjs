/**
 * @file Point each symbol in the API reference at the source it is written in.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/source-links
 */

// TypeDoc reads a package that re-exports another through its built
// declarations, so it places `isString` of `@openinf/util` in
// `util-core/dist/cjs/guards/is-string.d.ts`: a file that is not in the
// repository, and that no link can be made to. The same symbol is documented
// under the package that declares it, from its source, so the re-export
// borrows the place from there.

/** @typedef {{ fileName: string, line: number, url?: string }} Source */

/**
 * @typedef {object} Entry A documented symbol, as far as it is read here.
 * @property {string} name Its name, qualified below its package.
 * @property {string} packageName The package it is documented under.
 * @property {Source[]} sources Where TypeDoc found it.
 */

const DECLARATION = /(?:^|\/)([\w-]+)\/dist\/.+\.d\.ts$/;
const IN_REPOSITORY = /\/blob\/[^/]+\/([^#]+)/;

/**
 * Settles where every symbol is defined.
 * @param {Entry[]} entries Every documented symbol that has a source.
 * @returns {Map<Entry, Source[]>} What each one's sources should be: its own,
 *   named by their path in the repository, those of the symbol it re-exports,
 *   or none when neither can be linked to.
 */
export function settleSources(entries) {
  /** @type {Map<string, Source[]>} */
  const written = new Map();
  /** @type {Map<Entry, Source[]>} */
  const settled = new Map();
  /** @param {string} packageName @param {string} name */
  const key = (packageName, name) => `${packageName} ${name}`;

  for (const entry of entries) {
    const linked = entry.sources.flatMap((source) => {
      const path = source.url?.match(IN_REPOSITORY)?.[1];
      return path === undefined ? [] : [{ ...source, fileName: path }];
    });
    if (linked.length === 0) continue;

    settled.set(entry, linked);
    // Overloads share a name, and the first is where a reader starts.
    const own = key(entry.packageName, entry.name);
    if (!written.has(own)) written.set(own, linked);
  }

  for (const entry of entries) {
    if (settled.has(entry)) continue;

    const from = entry.sources[0]?.fileName.match(DECLARATION)?.[1];
    settled.set(entry, written.get(key(`@openinf/${from}`, entry.name)) ?? []);
  }

  return settled;
}
