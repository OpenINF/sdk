/**
 * @file Leave the namespaces that only type a guard's words out of the pages.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/typedoc-guard-expectations
 */

// The compiler declares the `expectation` of a guard in a namespace that has
// the guard's name. TypeDoc reads a package's exports from another package's
// declarations, so there it would give each guard a second entry, with a page
// that holds one `string` and no text.

import { Application, ReflectionKind } from 'typedoc';

/**
 * Whether a reflection is a namespace that holds an `expectation` and nothing
 * else.
 * @param {import('typedoc').DeclarationReflection} reflection The reflection.
 * @returns {boolean} `true` if it is; else, `false`.
 */
function onlyTypesExpectation(reflection) {
  return (
    reflection.kindOf(ReflectionKind.Namespace) &&
    reflection.children?.length === 1 &&
    reflection.children[0].name === 'expectation'
  );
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
        .filter(onlyTypesExpectation)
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
