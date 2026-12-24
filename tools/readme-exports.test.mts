/**
 * @file Holds the README's table of packages to what the packages export.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/readme-exports.test
 */
import { deepStrictEqual } from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const root = new URL('../', import.meta.url);

test('the README counts what each package exports', () => {
  const readme = readFileSync(new URL('README.md', root), 'utf8');
  const claimed = Object.fromEntries(
    [
      ...readme.matchAll(
        /^\| \[`@openinf\/[\w-]+`\]\(packages\/(?<directory>[\w-]+)\).*\|\s*(?<count>\d+) \|$/gm
      ),
    ].map(({ groups }) => [groups?.['directory'], Number(groups?.['count'])])
  );
  const actual = Object.fromEntries(
    readdirSync(new URL('packages/', root))
      .map((directory) => ({
        directory,
        manifest: JSON.parse(
          readFileSync(
            new URL(`packages/${directory}/package.json`, root),
            'utf8'
          )
        ) as { private?: boolean },
      }))
      .filter(({ manifest }) => !manifest.private)
      .map(({ directory }) => [
        directory,
        // A name with a leading underscore is for the other packages here.
        Object.keys(require(`../packages/${directory}`) as object).filter(
          (name) => !name.startsWith('_')
        ).length,
      ])
  );

  deepStrictEqual(claimed, actual);
});
