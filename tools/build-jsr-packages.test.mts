/**
 * @file Tests for the copy of the packages that JSR publishes.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/build-jsr-packages.test
 */
import { deepStrictEqual, strictEqual, throws } from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';

import {
  assertRelease,
  jsrConfig,
  nameImportedFiles,
} from './build-jsr-packages.mts';

describe('nameImportedFiles', () => {
  test('names the file or the index each relative import means', (t) => {
    const cwd = mkdtempSync(join(tmpdir(), 'sdk-jsr-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    mkdirSync(join(cwd, 'src/guards'), { recursive: true });
    for (const file of ['src/a.ts', 'src/guards/index.ts', 'types.ts']) {
      writeFileSync(join(cwd, file), '');
    }
    const from = join(cwd, 'src');
    const named = (source: string) => nameImportedFiles(source, from);

    strictEqual(named("export * from './a';"), "export * from './a.ts';");
    strictEqual(named("export * from './a.ts';"), "export * from './a.ts';");
    strictEqual(
      named("import type { T } from '../types';"),
      "import type { T } from '../types.ts';"
    );
    strictEqual(
      named("export * from './guards';"),
      "export * from './guards/index.ts';"
    );
    strictEqual(named("import './a';"), "import './a.ts';");
    strictEqual(named("import x from 'node:fs';"), "import x from 'node:fs';");
    throws(() => named("export * from './gone';"), /No file for '.\/gone'/);
  });
});

describe('jsrConfig', () => {
  const versions = new Map([['@openinf/a', '3.1.0']]);

  test('takes a dependency from JSR, at the version beside it', () => {
    deepStrictEqual(
      jsrConfig(
        {
          name: '@openinf/b',
          version: '3.1.0',
          license: 'MIT',
          dependencies: { '@openinf/a': 'workspace:^' },
        },
        versions
      ),
      {
        name: '@openinf/b',
        version: '3.1.0',
        license: 'MIT',
        exports: './src/index.ts',
        imports: { '@openinf/a': 'jsr:@openinf/a@^3.1.0' },
      }
    );
  });

  test('refuses a dependency that is not one of these packages', () => {
    const manifest = {
      name: '@openinf/b',
      version: '3.1.0',
      license: 'MIT',
      dependencies: { lodash: '^4.0.0' },
    };
    throws(() => jsrConfig(manifest, versions), /depends on lodash/);
  });
});

describe('assertRelease', () => {
  const same = new Map([
    ['@openinf/a', '3.1.0'],
    ['@openinf/b', '3.1.0'],
  ]);

  test('passes a workspace that was just versioned', () => {
    assertRelease(same, ['README.md', 'config.json']);
  });

  test('refuses one with changes that are not released', () => {
    throws(() => assertRelease(same, ['util.md']), /Not released yet: util/);
  });

  test('refuses one whose packages have different versions', () => {
    const mixed = new Map([...same, ['@openinf/c', '3.0.0']]);
    throws(() => assertRelease(mixed, []), /different versions/);
  });
});
