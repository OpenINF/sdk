/**
 * @file Leave the namespaces that only type what a guard says out of the pages.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/typedoc-guard-expectations
 */

// The compiler declares the `expectation` and the `jsonSchema` of a guard in a
// namespace that has the guard's name. TypeDoc reads a package's exports from
// another package's declarations, so there it would give each guard a second
// entry, with pages that hold a type and no text.

import { Application, ReflectionKind } from 'typedoc';

const said = new Set(['expectation', 'jsonSchema']);

/**
 * Whether a reflection is a namespace that holds what a guard says and nothing
 * else.
 * @param {import('typedoc').DeclarationReflection} reflection The reflection.
 * @returns {boolean} `true` if it is; else, `false`.
 */
function onlyTypesWhatIsSaid({ children = [] }) {
  return children.length > 0 && children.every(({ name }) => said.has(name));
}

/**
 * Registers the removal with TypeDoc.
 * @param {import('typedoc').Application} app The TypeDoc application.
 */
export function load(app) {
  app.on(Application.EVENT_PROJECT_REVIVE, (project) => {
    const removed = new Set(
      project
        .getReflectionsByKind(ReflectionKind.Namespace)
        .filter(onlyTypesWhatIsSaid)
    );

    for (const { parent } of removed) {
      for (const list of ['groups', 'categories']) {
        for (const section of parent[list] ?? []) {
          section.children = section.children.filter(
            (child) => !removed.has(child)
          );
        }
        parent[list] = parent[list]?.filter(
          ({ children }) => children.length > 0
        );
      }
    }

    for (const reflection of removed) project.removeReflection(reflection);
  });
}
