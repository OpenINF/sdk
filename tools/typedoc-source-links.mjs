/**
 * @file Correct where TypeDoc says each symbol is, and how it lays it out.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/typedoc-source-links
 */

// The corrections are written up in `source-links.mjs` and
// `signature-layout.mjs`, which hold no TypeDoc import so that their tests can
// load them on their own.

import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { ReflectionKind } from 'typedoc';
import { MarkdownRendererEvent } from 'typedoc-plugin-markdown';

import { layOutSignatures } from './signature-layout.mjs';
import { settleSources } from './source-links.mjs';

/**
 * Registers the corrections with TypeDoc.
 * @param {import('typedoc').Application} app The TypeDoc application.
 */
export function load(app) {
  app.renderer.on(MarkdownRendererEvent.BEGIN, (event) => {
    const reflections = Object.values(event.project.reflections).filter(
      (reflection) => reflection.sources?.length > 0
    );
    const entries = reflections.map((reflection) => {
      let module = reflection;
      while (module.parent && !module.kindOf(ReflectionKind.Module)) {
        module = module.parent;
      }

      return {
        packageName: module.name,
        name: reflection.getFullName().slice(module.name.length + 1),
        sources: reflection.sources,
      };
    });
    const settled = settleSources(entries);

    for (const [index, reflection] of reflections.entries()) {
      const sources = settled.get(entries[index]);
      reflection.sources = sources.length > 0 ? sources : undefined;
    }
  });

  // Prettier only works asynchronously, and a page is written synchronously,
  // so the signatures are laid out once the pages are on disk.
  app.renderer.postRenderAsyncJobs.push(async (output) => {
    await Promise.all(
      output.pages.map(async ({ url, filename }) => {
        const file = filename ?? join(output.outputDirectory, url);
        const markdown = await readFile(file, 'utf8');
        const laidOut = await layOutSignatures(markdown);
        if (laidOut !== markdown) await writeFile(file, laidOut);
      })
    );
  });
}
