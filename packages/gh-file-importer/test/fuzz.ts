// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// Generated input rather than chosen examples. A failure prints the smallest
// input that causes it, and the seed to repeat it with. How the writes overlap
// is up to the file system, so a repeat can need several tries.

import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join as pathJoin } from 'node:path';
import { after, afterEach, before, describe, it, mock } from 'node:test';

import fc from 'fast-check';

import { GhFileImporter } from '../src/index';

/** One import: how much it writes, and where to. */
const download = fc.record({
  size: fc.constantFrom(0, 1, 20, 70_000),
  // The last two are one file, by two paths.
  destPath: fc.constantFrom('README.md', 'docs/README.md', 'docs/./README.md'),
});

describe('generated imports that run at the same time', () => {
  let destDir: string;

  before(async () => {
    destDir = await mkdtemp(pathJoin(tmpdir(), 'gh-file-importer-fuzz-'));
  });

  after(() => rm(destDir, { recursive: true, force: true }));

  afterEach(() => {
    mock.reset();
  });

  it('should leave every file as one of them wrote it', async () => {
    const importer = new GhFileImporter({ destDir, logLevel: 'error' });
    // Each import writes one letter of its own, as often as its size says.
    const contentsOf = (index: number, size: number): string =>
      String.fromCodePoint(97 + index).repeat(size);

    mock.method(globalThis, 'fetch', (async (input) => {
      const { searchParams } = new URL(String(input));
      return new Response(
        contentsOf(
          Number(searchParams.get('index')),
          Number(searchParams.get('size'))
        )
      );
    }) as typeof globalThis.fetch);

    await fc.assert(
      fc.asyncProperty(
        fc.array(download, { minLength: 2, maxLength: 6 }),
        async (downloads) => {
          const files = await Promise.all(
            downloads.map(({ size, destPath }, index) =>
              importer.importUrl(
                `https://example.com/file?index=${index}&size=${size}`,
                destPath
              )
            )
          );

          for (const file of new Set(files)) {
            const contents = await readFile(file, 'utf8');
            const whole = downloads.some(
              ({ size }, index) =>
                files[index] === file && contents === contentsOf(index, size)
            );
            assert.ok(whole, `${file} holds a mixture`);
          }
        }
      ),
      { numRuns: 200 }
    );
  });
});
