/**
 * @file List each package's symbols by category in the navigation TypeDoc writes.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/typedoc-navigation-by-category
 */

// A package's own page lists what it exports under the `@category` headings,
// which are sections of the ECMAScript specification. The navigation file the
// Markdown plugin writes beside it, which the portal turns into its sidebar,
// lists the same symbols by kind instead -- classes, functions, type aliases
// -- because the plugin only reads categories that sit inside a kind, and
// with `categorizeByGroup` off ours sit on the package. So the sidebar and
// the page it sits beside disagree about how a package is organized.
//
// This regroups each package's entry in that file under the package's own
// categories, in the order its page gives them, and changes nothing for a
// package that categorizes nothing. A symbol the plugin lists that no
// category holds is kept, under "Other", which is what the page calls it too.

import { MarkdownRendererEvent } from 'typedoc-plugin-markdown';

/**
 * Every navigation entry beneath a package, at whatever depth, that names a
 * page, keyed by that page's path.
 * @param {Array<{path?: string, children?: unknown[]}>} nodes Navigation nodes.
 * @param {Map<string, object>} into Where to collect them.
 * @returns The same map.
 */
function entriesByPath(nodes, into = new Map()) {
  for (const node of nodes ?? []) {
    if (node.path !== undefined) into.set(node.path, node);
    else entriesByPath(node.children, into);
  }
  return into;
}

/**
 * Regroups one package's navigation entry by the categories of its module.
 * @param {{children?: object[]}} entry The package's navigation entry.
 * @param {{categories?: Array<{title: string, children: object[]}>}} module
 *   The package's reflection.
 * @param {(reflection: object) => string} pathOf The page path of a reflection.
 */
function regroup(entry, module, pathOf) {
  if (!module.categories?.length) return;

  const listed = entriesByPath(entry.children);
  const placed = new Set();
  const groups = [];

  for (const category of module.categories) {
    const children = [];
    for (const reflection of category.children) {
      const node = listed.get(pathOf(reflection));
      if (node === undefined || placed.has(node)) continue;
      placed.add(node);
      children.push(node);
    }
    if (children.length > 0) groups.push({ title: category.title, children });
  }

  const rest = [...listed.values()].filter((node) => !placed.has(node));
  if (rest.length > 0) groups.push({ title: 'Other', children: rest });

  entry.children = groups;
}

/**
 * Registers the regrouping with TypeDoc.
 * @param {import('typedoc').Application} app The TypeDoc application.
 */
export function load(app) {
  app.renderer.on(MarkdownRendererEvent.BEGIN, (event) => {
    const { router } = app.renderer;
    const pathOf = (reflection) =>
      router.hasOwnDocument(reflection) ? router.getFullUrl(reflection) : '';
    const modules = new Map(
      (event.project.children ?? []).map((module) => [module.name, module])
    );

    for (const entry of event.navigation ?? []) {
      const module = modules.get(entry.title);
      if (module !== undefined) regroup(entry, module, pathOf);
    }
  });
}
