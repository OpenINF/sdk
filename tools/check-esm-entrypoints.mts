/**
 * @file Load every package's ESM build, and hold it to what CommonJS exports.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/check-esm-entrypoints
 */

// Every package ships two builds, and the tests run only one of them: they
// import TypeScript sources compiled for CommonJS. `lint:packages`
// checks that `dist/esm` resolves for each kind of consumer, with publint and
// arethetypeswrong, but resolving is not loading: a build that throws on
// import, or that lost an export on its way through the ESM step, would pass
// both and reach npm.
//
// So this imports each package's ESM entry point, the file its `exports` map
// names for `import`, and compares what it exports with what `require` of the
// same package returns. The two builds come from one source, so they should
// agree exactly.
//
// It also refuses an import of a Node.js module from any package that is meant
// to run elsewhere. One such import, anywhere in what an entry point reaches,
// makes a bundler targeting browsers fail on every consumer of the package,
// while everything that runs here goes on working.
import fs from 'node:fs';
import { createRequire, isBuiltin } from 'node:module';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

import ts from 'typescript';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

/** The entry points of one package, as its `package.json` names them. */
interface Manifest {
  name: string;
  main?: string;
  exports?: { '.'?: { import?: { default?: string } } };
}

/** The packages that read and write files, and so only run on Node.js. */
const NODE_ONLY = new Set(['@openinf/gh-file-importer']);

const failures: string[] = [];
let checked = 0;

const directories = fs
  .readdirSync(path.join(ROOT, 'packages'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => path.join(ROOT, 'packages', entry.name));

for (const directory of directories) {
  const manifest = require(path.join(directory, 'package.json')) as Manifest;
  const esmPath = manifest.exports?.['.']?.import?.default;

  if (manifest.main === undefined || esmPath === undefined) {
    failures.push(
      `${manifest.name} declares no CommonJS main or no ESM import entry point`
    );
    continue;
  }

  const esmFile = path.join(directory, esmPath);
  const cjsFile = path.join(directory, manifest.main);

  if (!fs.existsSync(esmFile) || !fs.existsSync(cjsFile)) {
    process.stderr.write(
      `${manifest.name} is not built; run \`pnpm run build\` first.\n`
    );
    process.exit(1);
  }

  if (!NODE_ONLY.has(manifest.name)) {
    for (const file of fs.globSync(`${path.dirname(esmFile)}/**/*.mjs`)) {
      const { importedFiles } = ts.preProcessFile(
        fs.readFileSync(file, 'utf8')
      );
      for (const { fileName: source } of importedFiles) {
        if (isBuiltin(source)) {
          failures.push(
            `${path.relative(ROOT, file)} imports ${source}, so a browser ` +
              'bundle of it fails; reach it with _hostModule instead'
          );
        }
      }
    }
  }

  let namespace: Record<string, unknown>;

  try {
    // A file this repository builds, named by its own package.json: not input.
    // oxlint-disable-next-line no-unsanitized/method
    namespace = (await import(pathToFileURL(esmFile).href)) as Record<
      string,
      unknown
    >;
  } catch (error) {
    failures.push(
      `${manifest.name} failed to import its ESM build: ${String(error)}`
    );
    continue;
  }

  // Not filtering `default`: this imports the package's real ESM entry point,
  // so Node's synthetic CommonJS default does not apply, and a default export
  // present in one build and missing from the other is exactly a drift worth
  // reporting.
  const fromEsm = new Set(Object.keys(namespace));
  const fromCjs = new Set(
    Object.keys(require(cjsFile) as Record<string, unknown>)
  );

  if (fromEsm.size === 0) {
    failures.push(`${manifest.name} exports nothing from its ESM build`);
    continue;
  }

  const missing = [...fromCjs].filter((name) => !fromEsm.has(name)).sort();
  const extra = [...fromEsm].filter((name) => !fromCjs.has(name)).sort();

  if (missing.length > 0) {
    failures.push(
      `${manifest.name} is missing from its ESM build: ${missing.join(', ')}`
    );
  }
  if (extra.length > 0) {
    failures.push(
      `${manifest.name} exports from its ESM build only: ${extra.join(', ')}`
    );
  }

  checked += 1;
}

if (failures.length > 0) {
  process.stderr.write(`${failures.join('\n')}\n`);
  process.exit(1);
}

process.stdout.write(
  `${checked} ESM builds load, each exporting what CommonJS does.\n`
);
