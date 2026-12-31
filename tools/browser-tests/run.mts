/**
 * @file Run the packages' own tests in browsers.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/browser-tests/run
 */

// Engines disagree where the specification leaves room, and where one of them
// is behind it: what an error's `stack` holds, which values can be held weakly,
// how long it takes to list the keys of a big array. Node.js shows none of it.
//
// Usage, after `pnpm run build` and `pnpm -r exec tsc -p tsconfig.test.json`:
//
//   pnpm run test:browsers [--older] chromium firefox webkit
//
// `--older` takes the browsers of an older Playwright. The browsers themselves
// come from `node node_modules/playwright-core/cli.js install`, or the same in
// `playwright-older`.
import fs from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { setTimeout } from 'node:timers/promises';
import { parseArgs } from 'node:util';

import { build } from 'esbuild';
import type { Browser, BrowserType, Page } from 'playwright-core';

import { expectedFailures } from './expected-failures.mts';
import type { Result } from './shims/test.mts';

type Engine = 'chromium' | 'firefox' | 'webkit';

const PAGES_AT_ONCE = 4;
const FILE_TIMEOUT = 60_000;

const here = import.meta.dirname;
const root = path.resolve(here, '../..');

const { positionals, values: options } = parseArgs({
  allowPositionals: true,
  options: { older: { type: 'boolean' } },
});
if (positionals.length === 0) {
  throw new Error('Name a browser: chromium, firefox or webkit.');
}

const testFiles = fs
  .globSync('packages/*/test-dist/test/**/*.js', { cwd: root })
  .filter((file) => !file.includes(`${path.sep}fixtures${path.sep}`))
  // The importer writes to a disk, so it is only for Node.js.
  .filter((file) => !file.includes('gh-file-importer'));

// A test that needs any other Node.js module is about Node.js.
const shims = new Map([
  ['node:assert', 'assert.mts'],
  ['node:assert/strict', 'assert.mts'],
  ['node:test', 'test.mts'],
  ['node:vm', 'vm.mts'],
]);
const isForBrowsers = (file: string): boolean => {
  const code = fs.readFileSync(path.join(root, file), 'utf8');
  const modules = code.matchAll(/\brequire\("(node:[^"]+)"\)/g);
  return (
    !/\bmock\.module\(|\brequire\.resolve\(/.test(code) &&
    [...modules].every(([, name]) => shims.has(name!))
  );
};

const files = testFiles.filter(isForBrowsers);
if (files.length === 0) throw new Error('The tests have not been built.');
const page = path.relative(root, path.join(here, 'page.mts'));
files.push(page);

const { outputFiles } = await build({
  absWorkingDir: root,
  bundle: true,
  entryPoints: files,
  format: 'iife',
  // Messages name the classes that tests declare.
  keepNames: true,
  outbase: root,
  outdir: root,
  plugins: [
    {
      name: 'stand-ins for Node.js',
      setup({ onLoad, onResolve }) {
        onResolve({ filter: /^node:/ }, ({ path: name }) => ({
          path: path.join(here, 'shims', shims.get(name)!),
        }));
        // The `assert` package expects a bundler to provide `process`. Only it
        // gets one, so that what is tested finds none, as in a page.
        onLoad(
          { filter: /node_modules[\\/](?:assert|util)[\\/].*\.js$/ },
          ({ path: file }) => ({
            contents: `var process = { env: {} };\n${fs.readFileSync(file, 'utf8')}`,
          })
        );
      },
    },
  ],
  target: 'es2024',
  write: false,
});
const scripts = new Map(
  outputFiles.map(({ path: file, text }) => [
    `/${path.relative(root, file).split(path.sep).join('/')}`,
    text,
  ])
);

const server = createServer((request, response) => {
  const file = new URL(request.url!, 'http://localhost').pathname;
  // A page only has `SharedArrayBuffer` when it is isolated from other sites.
  response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  response.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  const script = scripts.get(file);
  if (script !== undefined) {
    response.setHeader('Content-Type', 'text/javascript; charset=utf-8');
    response.end(script);
  } else if (scripts.has(`${file}.js`)) {
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.end(`<!doctype html><body><script src="${file}.js"></script>`);
  } else {
    response.writeHead(404).end();
  }
});
await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

interface Outcome {
  failures: Map<string, string>;
  passed: number;
  skipped: number;
}

const failed = (error: unknown): Result[] => [
  { error: String(error), name: '(the file itself)' },
];

async function runFile(tab: Page, file: string): Promise<Result[] | undefined> {
  let pageError: Error | undefined;
  const keepError = (error: Error): void => {
    pageError ??= error;
  };
  tab.on('pageerror', keepError);
  const loadAndRun = async (): Promise<Result[]> => {
    await tab.goto(origin + file.replace(/\.js$/, ''), { timeout: 0 });
    return pageError ? [] : tab.evaluate<Result[]>('runTests()');
  };
  try {
    const results = await Promise.race([
      loadAndRun().catch(failed),
      setTimeout(FILE_TIMEOUT, undefined, { ref: false }),
    ]);
    // Nothing catches what a timer throws, so no test fails by it.
    return pageError && results ? [...results, ...failed(pageError)] : results;
  } finally {
    tab.off('pageerror', keepError);
  }
}

async function runAll(browser: Browser): Promise<Outcome> {
  const outcome: Outcome = { failures: new Map(), passed: 0, skipped: 0 };
  const queue = [...scripts.keys()];
  const worker = async (): Promise<void> => {
    let tab = await browser.newPage();
    for (let file = queue.shift(); file !== undefined; file = queue.shift()) {
      const results = await runFile(tab, file);
      // A page stuck in a loop never lets go of its tab.
      if (results === undefined) tab = await browser.newPage();
      for (const { error, name } of results ?? failed('No answer in a minute.'))
        if (error === undefined) outcome.passed += 1;
        else if (error === null) outcome.skipped += 1;
        else outcome.failures.set(`${file} > ${name}`, error);
    }
  };
  await Promise.all(Array.from({ length: PAGES_AT_ONCE }, worker));
  return outcome;
}

// Type-checking fails on the older one's declarations, which `require` leaves out.
const playwright = createRequire(import.meta.url)(
  options.older ? 'playwright-older' : 'playwright-core'
) as Record<Engine, BrowserType>;

for (const engine of positionals as Engine[]) {
  const browser = await playwright[engine].launch();
  const { failures, passed, skipped } = await runAll(browser);

  const tab = await browser.newPage();
  await tab.goto(
    `${origin}/${page
      .replace(/\.mts$/, '')
      .split(path.sep)
      .join('/')}`
  );
  const expected = new Set<string>();
  for (const { file, tests, where } of expectedFailures)
    if (where === undefined || (await tab.evaluate(where)))
      for (const test of tests) expected.add(`/${file}.js > ${test}`);

  const unexpected = [...failures].filter(([test]) => !expected.has(test));
  const wrong = [
    ...unexpected.map(
      ([test, error]) => `${test}\n${error.replace(/^/gm, '    ')}`
    ),
    ...[...expected]
      .filter((test) => !failures.has(test))
      .map(
        (test) => `${test}\n    Passes, or is gone. Remove it from the list.`
      ),
  ].sort();

  console.log(
    `${engine} ${browser.version()}: ${passed} passed, ${skipped} skipped, ` +
      `${failures.size} failed, of which ${failures.size - unexpected.length} as expected.`
  );
  for (const fault of wrong) console.error(`✖ ${fault}`);
  if (wrong.length > 0) process.exitCode = 1;
}
// `process.exit` drops what a pipe has not taken yet.
for (const stream of [process.stdout, process.stderr])
  await new Promise((resolve) => stream.write('', resolve));
// Closing a browser waits for its pages, one of which may be stuck.
process.exit();
