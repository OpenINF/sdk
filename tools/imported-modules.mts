/**
 * @file List the modules that a JavaScript module loads.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/imported-modules
 */

import ts from 'typescript';

/**
 * Lists the modules named in a module's `import` and `export … from`
 * statements, and in its calls of `import()` with a plain string. The code is
 * parsed, so what only looks like one inside a string or a comment is not
 * taken for one.
 * @param code The source of a JavaScript module.
 * @returns The specifiers, in the order they appear.
 */
export function importedModules(code: string): string[] {
  const found: string[] = [];
  const add = (specifier: ts.Node | undefined): void => {
    if (specifier !== undefined && ts.isStringLiteralLike(specifier)) {
      found.push(specifier.text);
    }
  };
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      add(node.moduleSpecifier);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword
    ) {
      add(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile('module.mjs', code, ts.ScriptTarget.Latest));
  return found;
}
