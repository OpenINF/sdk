// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.
import assert from 'node:assert/strict';
import {
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import {
  join as pathJoin,
  parse as pathParse,
  relative as pathRelative,
} from 'node:path';
import { afterEach, describe, it, mock } from 'node:test';

function freshRequire(id: string) {
  delete require.cache[require.resolve(id)];
  return require(id);
}

// Node.js 24.15 renamed mock.module's `namedExports` option to `exports`, and
// warns about the old name. The Node.js 22 line only accepts the old one.
const [nodeMajor = 0, nodeMinor = 0] = process.versions.node
  .split('.')
  .map(Number);
const exportsOption =
  nodeMajor > 24 || (nodeMajor === 24 && nodeMinor >= 15)
    ? 'exports'
    : 'namedExports';

interface ApiRequest {
  owner: string;
  repo: string;
  path?: string;
  ref?: string;
  /** Whether the raw contents are asked for, rather than JSON. */
  raw?: true;
}

type Fetch = typeof globalThis.fetch;

/**
 * Stands in for GitHub's contents API. A request for anything else fails.
 * @param getContent Answers a request: with a `Response` as it is, or with
 * anything else as JSON.
 * @returns The mock of `getContent`, and the headers of every request.
 */
function mockGitHub(getContent: (request: ApiRequest) => unknown) {
  const answer = mock.fn(getContent);
  const headers: Headers[] = [];
  const fetchApi: Fetch = async (input, init) => {
    const url = new URL(String(input));
    assert.strictEqual(url.origin, 'https://api.github.com');
    const [, owner = '', repo = '', path = ''] =
      /^\/repos\/([^/]+)\/([^/]+)\/contents(?:\/(.+))?$/.exec(url.pathname) ??
      [];
    const ref = url.searchParams.get('ref');
    const sent = new Headers(init?.headers);
    headers.push(sent);
    const result = await answer({
      owner: decodeURIComponent(owner),
      repo: decodeURIComponent(repo),
      ...(path === '' ? {} : { path: decodeURIComponent(path) }),
      ...(ref === null ? {} : { ref }),
      ...(sent.get('accept')?.includes('raw') ? { raw: true } : {}),
    });
    return result instanceof Response ? result : Response.json(result);
  };
  mock.method(globalThis, 'fetch', fetchApi);
  return { getContent: answer, headers };
}

/** Runs a function with `GITHUB_TOKEN` set, or unset for `undefined`. */
async function withToken(
  token: string | undefined,
  run: () => Promise<void>
): Promise<void> {
  const previous = process.env['GITHUB_TOKEN'];
  if (token === undefined) delete process.env['GITHUB_TOKEN'];
  else process.env['GITHUB_TOKEN'] = token;
  try {
    await run();
  } finally {
    if (previous === undefined) delete process.env['GITHUB_TOKEN'];
    else process.env['GITHUB_TOKEN'] = previous;
  }
}

function mockFetch(
  body: string | Uint8Array,
  response: { ok?: boolean; status?: number; statusText?: string } = {}
): void {
  const bytes = typeof body === 'string' ? Buffer.from(body, 'utf-8') : body;
  const { fetch } = globalThis;
  const answer = {
    ok: response.ok ?? true,
    status: response.status ?? 200,
    statusText: response.statusText ?? 'OK',
    text: async () => new TextDecoder().decode(bytes),
    arrayBuffer: async () => new Uint8Array(bytes).buffer,
  };
  mock.method(globalThis, 'fetch', (async (input) =>
    // Left to `mockGitHub`, for a test that uses both.
    String(input).startsWith('https://api.github.com/')
      ? fetch(input)
      : answer) as Fetch);
}

/**
 * A PNG signature, a Latin-1 `é` (not valid UTF-8 on its own), and a
 * byte-order mark: each one is changed by a decode and re-encode as UTF-8.
 */
const binaryCases = [
  [
    'PNG-like bytes',
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0xff]),
  ],
  ['a Latin-1 byte', Buffer.from([0x63, 0x61, 0x66, 0xe9])],
  ['a UTF-8 byte-order mark', Buffer.from([0xef, 0xbb, 0xbf, 0x68, 0x69])],
] as const;

describe('GhFileImporter', () => {
  afterEach(() => {
    mock.reset();
  });

  describe('constructor', () => {
    it('should throw MissingOptionError when destDir is omitted', () => {
      const { GhFileImporter } = freshRequire('../src/index');
      assert.throws(() => new GhFileImporter({}), /destDir/);
    });

    it('should throw when destDir is not a string', () => {
      const { GhFileImporter } = freshRequire('../src/index');
      assert.throws(() => new GhFileImporter({ destDir: 123 }));
    });

    it('should throw when destDir is an empty string', () => {
      const { GhFileImporter } = freshRequire('../src/index');
      assert.throws(() => new GhFileImporter({ destDir: '' }));
    });

    for (const [label, token, auth, sent] of [
      ['no token when there is none', undefined, undefined, null],
      ['the token in GITHUB_TOKEN', 'env-token', undefined, 'Bearer env-token'],
      ['options.auth over GITHUB_TOKEN', 'env-token', 'mine', 'Bearer mine'],
      ['no token when options.auth is empty', 'env-token', '', null],
    ] as const) {
      it(`should send ${label}`, async () => {
        const { headers } = mockGitHub(() => []);
        const { GhFileImporter } = freshRequire('../src/index');
        await withToken(token, async () => {
          const importer = new GhFileImporter({ destDir: '/tmp', auth });
          await importer.fetchContent({ owner: 'o', repo: 'r' });
        });
        assert.strictEqual(headers.length, 1);
        assert.strictEqual(headers[0]?.get('authorization'), sent);
      });
    }

    it('should log its requests, without the token, through options.log', async () => {
      mockGitHub(() => []);
      const { GhFileImporter } = freshRequire('../src/index');
      const lines: string[] = [];
      const unexpected = (line: string): never => {
        throw new Error(`unexpected: ${line}`);
      };
      const log = {
        trace: unexpected,
        debug: (line: string): void => {
          lines.push(line);
        },
        info: unexpected,
        warn: unexpected,
        error: unexpected,
        fatal: unexpected,
      };
      const importer = new GhFileImporter({
        destDir: '/tmp',
        auth: 'secret',
        log,
      });
      assert.strictEqual(importer.log, log);
      await importer.fetchContent({
        owner: 'o',
        repo: 'r',
        path: 'a b',
        ref: 'main',
      });
      assert.deepStrictEqual(lines, [
        'GET https://api.github.com/repos/o/r/contents/a%20b?ref=main',
      ]);
    });

    it('should let options.log take precedence over options.logLevel', () => {
      const { GhFileImporter } = freshRequire('../src/index');
      const custom = {
        trace: () => {},
        debug: () => {},
        info: () => {},
        warn: () => {},
        error: () => {},
        fatal: () => {},
      };
      const importer = new GhFileImporter({
        destDir: '/tmp',
        logLevel: 'error',
        log: custom,
      });
      assert.strictEqual(importer.log, custom);
    });

    it('should throw when logLevel does not name a level', () => {
      const { GhFileImporter } = freshRequire('../src/index');
      assert.throws(
        () => new GhFileImporter({ destDir: '/tmp', logLevel: 'verbose' }),
        /logLevel/
      );
    });
  });

  describe('fetchContent', () => {
    it('should reject a non-string owner', async () => {
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });
      await assert.rejects(() =>
        importer.fetchContent({ owner: 42, repo: 'repo' })
      );
    });

    it('should reject an empty repo', async () => {
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });
      await assert.rejects(() =>
        importer.fetchContent({ owner: 'owner', repo: '' })
      );
    });

    it('should ask GitHub with only owner/repo when path and ref are omitted', async () => {
      const { getContent } = mockGitHub(() => ({}));
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });

      await importer.fetchContent({ owner: 'octocat', repo: 'Hello-World' });

      assert.strictEqual(getContent.mock.callCount(), 1);
      assert.deepStrictEqual(getContent.mock.calls[0]?.arguments[0], {
        owner: 'octocat',
        repo: 'Hello-World',
      });
    });

    // The built-in logger defaults to 'info', so these two debug messages are
    // only emitted when logLevel asks for them.
    it('should emit the omitted-path and omitted-ref debug messages at debug level', async () => {
      mockGitHub(() => ({}));
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({
        destDir: '/tmp',
        logLevel: 'debug',
      });

      const messages: string[] = [];
      mock.method(console, 'info', (...args: unknown[]) => {
        messages.push(String(args[0]));
      });

      await importer.fetchContent({ owner: 'octocat', repo: 'Hello-World' });

      assert.strictEqual(messages.length, 3);
      assert.match(messages[0] ?? '', /path/);
      assert.match(messages[0] ?? '', /root directory/);
      assert.match(messages[1] ?? '', /ref/);
      assert.match(messages[1] ?? '', /default branch/);
      assert.match(messages[2] ?? '', /GET https:/);
    });

    it('should stay silent about omitted path and ref at the default level', async () => {
      mockGitHub(() => ({}));
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });

      const messages: string[] = [];
      mock.method(console, 'info', (...args: unknown[]) => {
        messages.push(String(args[0]));
      });

      await importer.fetchContent({ owner: 'octocat', repo: 'Hello-World' });

      assert.deepStrictEqual(messages, []);
    });

    it('should pass path and ref through when provided', async () => {
      const { getContent } = mockGitHub(() => ({}));
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });

      await importer.fetchContent({
        owner: 'octocat',
        repo: 'Hello-World',
        path: 'README.md',
        ref: 'main',
      });

      assert.deepStrictEqual(getContent.mock.calls[0]?.arguments[0], {
        owner: 'octocat',
        repo: 'Hello-World',
        path: 'README.md',
        ref: 'main',
      });
    });

    it('should return a directory listing as-is', async () => {
      const listing = [{ type: 'file', name: 'README.md' }];
      mockGitHub(() => listing);
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });

      const result = await importer.fetchContent({
        owner: 'octocat',
        repo: 'Hello-World',
      });

      assert.deepStrictEqual(result, listing);
    });

    it('should throw what GitHub says went wrong', async () => {
      const { GhFileImporter, GhRequestError } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });
      const location = { owner: 'octocat', repo: 'Hello-World' };

      mockGitHub(() =>
        Response.json({ message: 'Not Found' }, { status: 404 })
      );
      await assert.rejects(
        () => importer.fetchContent(location),
        (error: InstanceType<typeof GhRequestError>) => {
          assert.ok(error instanceof GhRequestError);
          assert.strictEqual(error.name, 'GhRequestError');
          assert.strictEqual(error.message, 'Not Found');
          assert.strictEqual(error.status, 404);
          return true;
        }
      );

      for (const body of ['<html>', '{}', 'null']) {
        mock.reset();
        mockGitHub(
          () => new Response(body, { status: 502, statusText: 'Bad Gateway' })
        );
        await assert.rejects(() => importer.fetchContent(location), {
          message: 'HTTP 502 Bad Gateway',
          status: 502,
        });
      }
    });

    it('should not let a location lead to another address', async () => {
      const { getContent } = mockGitHub(() => []);
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });

      for (const [part, value] of [
        ['owner', '..'],
        ['repo', '.'],
        ['path', '..'],
        ['path', 'docs/../../../../../user'],
        ['path', 'docs/.'],
      ] as const) {
        await assert.rejects(
          () => importer.fetchContent({ owner: 'o', repo: 'r', [part]: value }),
          { name: 'InvalidArgValueError', message: new RegExp(part) }
        );
      }
      assert.strictEqual(getContent.mock.callCount(), 0);

      const location = {
        owner: 'o/x',
        repo: 'r?y=1#z',
        path: 'docs/a%2F..%2Fb?c#d',
        ref: 'v1&x=2',
      };
      await importer.fetchContent(location);
      assert.deepStrictEqual(getContent.mock.calls[0]?.arguments[0], location);
    });
  });

  describe('isContentFile', () => {
    it('should return true for a file entry', () => {
      const { isContentFile } = freshRequire('../src/index');
      assert.strictEqual(isContentFile({ type: 'file' }), true);
    });

    it('should return false for a directory listing (array)', () => {
      const { isContentFile } = freshRequire('../src/index');
      assert.strictEqual(isContentFile([{ type: 'file' }]), false);
    });

    it('should return false for a symlink entry', () => {
      const { isContentFile } = freshRequire('../src/index');
      assert.strictEqual(isContentFile({ type: 'symlink' }), false);
    });

    it('should return false for a submodule entry', () => {
      const { isContentFile } = freshRequire('../src/index');
      assert.strictEqual(isContentFile({ type: 'submodule' }), false);
    });
  });

  describe('fetchFileText', () => {
    it('should reject a non-string path', async () => {
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });
      await assert.rejects(() =>
        importer.fetchFileText({ owner: 'o', repo: 'r', path: 42 })
      );
    });

    it('should base64-decode the returned content', async () => {
      const encoded = Buffer.from('hello world', 'utf-8').toString('base64');
      mockGitHub(() => ({
        type: 'file',
        content: encoded,
        encoding: 'base64',
      }));
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });

      const result = await importer.fetchFileText({
        owner: 'octocat',
        repo: 'Hello-World',
        path: 'README.md',
      });

      assert.strictEqual(result, 'hello world');
    });

    it('should throw when path resolves to a directory', async () => {
      mockGitHub(() => [{ type: 'file', name: 'README.md' }]);
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });

      await assert.rejects(
        () =>
          importer.fetchFileText({
            owner: 'octocat',
            repo: 'Hello-World',
            path: 'src',
          }),
        /did not resolve to a file/
      );
    });

    it('should throw when path resolves to a symlink', async () => {
      mockGitHub(() => ({ type: 'symlink' }));
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });

      await assert.rejects(() =>
        importer.fetchFileText({
          owner: 'octocat',
          repo: 'Hello-World',
          path: 'some-symlink',
        })
      );
    });
  });

  describe('fetchUrlText', () => {
    it('should reject an empty url', async () => {
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });
      await assert.rejects(() => importer.fetchUrlText(''));
    });

    it('should return the fetched body text', async () => {
      mockFetch('raw file contents');
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });

      const result = await importer.fetchUrlText(
        'https://raw.githubusercontent.com/octocat/Hello-World/main/README.md'
      );

      assert.strictEqual(result, 'raw file contents');
    });

    it('should percent-encode control characters in the URL it logs and reports', async () => {
      mockFetch('gone', { ok: false, status: 410, statusText: 'Gone' });
      const { GhFileImporter } = freshRequire('../src/index');
      const lines: string[] = [];
      const record = (line: string): void => {
        lines.push(line);
      };
      const importer = new GhFileImporter({
        destDir: '/tmp',
        log: {
          trace: record,
          debug: record,
          info: record,
          warn: record,
          error: record,
          fatal: record,
        },
      });

      const error = await importer
        .fetchUrlText('https://example.com/x\r\n1 forged\u001b[2Jy\u0085z')
        .catch((caught: unknown) => caught as Error);

      assert.strictEqual(lines.length, 1);
      for (const text of [lines[0] ?? '', error.message]) {
        assert.match(text, /x%0D%0A1 forged%1B\[2Jy%85z/);
        assert.doesNotMatch(text, /[\r\n\u0085]|\u001b\[2J/);
      }
    });

    it('should reject a non-success HTTP response', async () => {
      mockFetch('not found', {
        ok: false,
        status: 404,
        statusText: 'Not Found',
      });
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp' });

      await assert.rejects(
        () => importer.fetchUrlText('https://example.com/missing.txt'),
        /HTTP 404 Not Found/
      );
    });
  });

  describe('importFile', () => {
    it('should write the fetched repo file to destDir, preserving nested paths', async () => {
      const encoded = Buffer.from('from GitHub', 'utf-8').toString('base64');
      mockGitHub(() => ({
        type: 'file',
        content: encoded,
        encoding: 'base64',
      }));
      const { GhFileImporter } = freshRequire('../src/index');

      const destDir = await mkdtemp(pathJoin(tmpdir(), 'gh-file-importer-'));
      try {
        const importer = new GhFileImporter({ destDir });
        const written = await importer.importFile({
          owner: 'octocat',
          repo: 'Hello-World',
          path: 'docs/README.md',
        });

        assert.strictEqual(written, pathJoin(destDir, 'docs', 'README.md'));
        const contents = await readFile(written, 'utf-8');
        assert.strictEqual(contents, 'from GitHub');
      } finally {
        await rm(destDir, { recursive: true, force: true });
      }
    });

    it('should write to destPath when provided, instead of location.path', async () => {
      const encoded = Buffer.from('from GitHub', 'utf-8').toString('base64');
      mockGitHub(() => ({
        type: 'file',
        content: encoded,
        encoding: 'base64',
      }));
      const { GhFileImporter } = freshRequire('../src/index');

      const destDir = await mkdtemp(pathJoin(tmpdir(), 'gh-file-importer-'));
      try {
        const importer = new GhFileImporter({ destDir });
        const written = await importer.importFile(
          { owner: 'octocat', repo: 'Hello-World', path: 'docs/README.md' },
          'renamed.md'
        );

        assert.strictEqual(written, pathJoin(destDir, 'renamed.md'));
        const contents = await readFile(written, 'utf-8');
        assert.strictEqual(contents, 'from GitHub');
      } finally {
        await rm(destDir, { recursive: true, force: true });
      }
    });
  });

  describe('importFile bytes', () => {
    for (const [label, bytes] of binaryCases) {
      it(`should write ${label} unchanged from base64 contents`, async () => {
        mockGitHub(() => ({
          type: 'file',
          content: bytes.toString('base64'),
          encoding: 'base64',
        }));
        const { GhFileImporter } = freshRequire('../src/index');

        const destDir = await mkdtemp(pathJoin(tmpdir(), 'gh-file-importer-'));
        try {
          const importer = new GhFileImporter({ destDir });
          const written = await importer.importFile({
            owner: 'octocat',
            repo: 'Hello-World',
            path: 'asset.bin',
          });

          assert.deepStrictEqual(await readFile(written), bytes);
        } finally {
          await rm(destDir, { recursive: true, force: true });
        }
      });

      it(`should write ${label} unchanged from raw contents`, async () => {
        // GitHub omits the encoded body for large files, which sends the
        // import through the second, raw request instead.
        mockGitHub(({ raw }) =>
          raw
            ? new Response(bytes)
            : { type: 'file', content: '', encoding: 'none' }
        );
        const { GhFileImporter } = freshRequire('../src/index');

        const destDir = await mkdtemp(pathJoin(tmpdir(), 'gh-file-importer-'));
        try {
          const importer = new GhFileImporter({ destDir });
          const written = await importer.importFile({
            owner: 'octocat',
            repo: 'Hello-World',
            path: 'asset.bin',
          });

          assert.deepStrictEqual(await readFile(written), bytes);
        } finally {
          await rm(destDir, { recursive: true, force: true });
        }
      });
    }
  });

  describe('importUrl', () => {
    for (const [label, bytes] of binaryCases) {
      it(`should write ${label} unchanged`, async () => {
        mockFetch(bytes);
        const { GhFileImporter } = freshRequire('../src/index');

        const destDir = await mkdtemp(pathJoin(tmpdir(), 'gh-file-importer-'));
        try {
          const importer = new GhFileImporter({ destDir });
          const written = await importer.importUrl(
            'https://example.com/asset.bin'
          );

          assert.deepStrictEqual(await readFile(written), bytes);
        } finally {
          await rm(destDir, { recursive: true, force: true });
        }
      });
    }

    it('should write the fetched URL contents to destDir, named from the URL', async () => {
      mockFetch('from url');
      const { GhFileImporter } = freshRequire('../src/index');

      const destDir = await mkdtemp(pathJoin(tmpdir(), 'gh-file-importer-'));
      try {
        const importer = new GhFileImporter({ destDir });
        const written = await importer.importUrl(
          'https://raw.githubusercontent.com/octocat/Hello-World/main/README.md'
        );

        assert.strictEqual(written, pathJoin(destDir, 'README.md'));
        const contents = await readFile(written, 'utf-8');
        assert.strictEqual(contents, 'from url');
      } finally {
        await rm(destDir, { recursive: true, force: true });
      }
    });

    it('should write to destPath when provided, instead of the URL basename', async () => {
      mockFetch('from url');
      const { GhFileImporter } = freshRequire('../src/index');

      const destDir = await mkdtemp(pathJoin(tmpdir(), 'gh-file-importer-'));
      try {
        const importer = new GhFileImporter({ destDir });
        const written = await importer.importUrl(
          'https://raw.githubusercontent.com/octocat/Hello-World/main/README.md',
          'nested/renamed.md'
        );

        assert.strictEqual(written, pathJoin(destDir, 'nested', 'renamed.md'));
        const contents = await readFile(written, 'utf-8');
        assert.strictEqual(contents, 'from url');
      } finally {
        await rm(destDir, { recursive: true, force: true });
      }
    });

    it('should not mix two imports that are written to one file', async () => {
      const long = 'a'.repeat(20);
      mock.method(
        globalThis,
        'fetch',
        (async (input) =>
          new Response(String(input).includes('/long/') ? long : 'b')) as Fetch
      );
      const { GhFileImporter } = freshRequire('../src/index');

      const destDir = await mkdtemp(pathJoin(tmpdir(), 'gh-file-importer-'));
      try {
        const importer = new GhFileImporter({ destDir, logLevel: 'error' });
        // Which import is last varies, so one round proves little.
        for (let round = 0; round < 100; round += 1) {
          const [written] = await Promise.all([
            importer.importUrl('https://example.com/long/README.md'),
            importer.importUrl('https://example.com/short/README.md'),
          ]);
          const contents = await readFile(written, 'utf-8');
          assert.ok(contents === long || contents === 'b', contents);
        }
      } finally {
        await rm(destDir, { recursive: true, force: true });
      }
    });

    it('should create a destination directory that does not exist yet', async () => {
      // The physical root has to be resolved to be compared against, and
      // resolving one that is not there is an `ENOENT`. Importing into a
      // fresh directory is the ordinary case, not an edge one.
      mockFetch('from url');
      const { GhFileImporter } = freshRequire('../src/index');

      const base = await mkdtemp(pathJoin(tmpdir(), 'gh-file-importer-'));
      try {
        const destDir = pathJoin(base, 'not', 'created', 'yet');
        const importer = new GhFileImporter({ destDir });
        const written = await importer.importUrl('https://example.com/a.txt');

        assert.strictEqual(written, pathJoin(destDir, 'a.txt'));
        assert.strictEqual(await readFile(written, 'utf-8'), 'from url');
      } finally {
        await rm(base, { recursive: true, force: true });
      }
    });

    it('should refuse a URL whose pathname names a directory', async () => {
      // `basename('/releases/')` answers `releases` rather than nothing, so
      // the empty-filename check accepts it and the response is written as a
      // file named after the directory.
      mockFetch('from url');
      const { GhFileImporter } = freshRequire('../src/index');

      const destDir = await mkdtemp(pathJoin(tmpdir(), 'gh-file-importer-'));
      try {
        const importer = new GhFileImporter({ destDir });

        for (const url of [
          'https://example.com/releases/',
          'https://example.com/a/b/',
          'https://example.com/',
        ]) {
          await assert.rejects(
            () => importer.importUrl(url),
            /pathname names a directory|does not contain a filename/
          );
        }

        // An explicit destination is the caller's to choose, so the shape of
        // the URL stops mattering.
        assert.strictEqual(
          await importer.importUrl(
            'https://example.com/releases/',
            'chosen.txt'
          ),
          pathJoin(destDir, 'chosen.txt')
        );
      } finally {
        await rm(destDir, { recursive: true, force: true });
      }
    });

    it('should ignore query and fragment text when deriving the filename', async () => {
      mockFetch('from url');
      const { GhFileImporter } = freshRequire('../src/index');

      const destDir = await mkdtemp(pathJoin(tmpdir(), 'gh-file-importer-'));
      try {
        const importer = new GhFileImporter({ destDir });
        const written = await importer.importUrl(
          'https://example.com/releases/archive.tgz?download=1#asset'
        );

        assert.strictEqual(written, pathJoin(destDir, 'archive.tgz'));
        assert.strictEqual(await readFile(written, 'utf-8'), 'from url');
      } finally {
        await rm(destDir, { recursive: true, force: true });
      }
    });
  });
});

describe('path traversal', () => {
  // This block is a sibling of the GhFileImporter suite, so it needs its own
  // reset; node:test refuses to mock a module that is already mocked.
  afterEach(() => {
    mock.reset();
  });

  const escapes = [
    ['../outside.txt', 'a relative escape'],
    ['../../../../etc/cron.d/evil', 'a deep relative escape'],
    ['/etc/passwd', 'an absolute path'],
    ['../safe-evil/pwn.txt', 'a sibling directory sharing the prefix'],
  ] as const;

  for (const [destPath, label] of escapes) {
    it(`should refuse ${label}`, async () => {
      mockFetch('payload');
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: '/tmp/safe' });

      await assert.rejects(
        () => importer.importUrl('https://example.com/x', destPath),
        /resolves outside/
      );
    });
  }

  for (const destPath of ['', '.', 'a/..']) {
    it(`should name destPath when ${JSON.stringify(destPath)} is destDir itself`, async () => {
      // Its parent is outside destDir, which a later check would otherwise
      // report as a symbolic link escaping it.
      mockGitHub(() => ({ type: 'file', content: '', encoding: 'base64' }));
      mockFetch('payload');
      const { GhFileImporter } = freshRequire('../src/index');
      const dir = await mkdtemp(pathJoin(tmpdir(), 'ghfi-'));
      try {
        const importer = new GhFileImporter({ destDir: dir });
        const expected = {
          name: 'InvalidArgValueError',
          message:
            /^The argument .destPath. is invalid because it resolves to .* itself/,
        };

        await assert.rejects(
          () =>
            importer.importFile(
              { owner: 'octocat', repo: 'Hello-World', path: 'x' },
              destPath
            ),
          expected
        );
        // An empty destPath is refused before the request, as an empty
        // string, but it is still destPath that is named and not url.
        await assert.rejects(
          () => importer.importUrl('https://example.com/x', destPath),
          destPath === ''
            ? {
                name: 'InvalidArgValueError',
                message:
                  /^The argument .destPath. is invalid because an empty string/,
              }
            : expected
        );
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    });
  }

  it('should still allow a nested path inside destDir', async () => {
    mockFetch('payload');
    const { GhFileImporter } = freshRequire('../src/index');
    const dir = await mkdtemp(pathJoin(tmpdir(), 'ghfi-'));
    try {
      const importer = new GhFileImporter({ destDir: dir });
      const written = await importer.importUrl(
        'https://example.com/x',
        'a/b/ok.txt'
      );
      assert.ok(written.startsWith(dir));
      assert.strictEqual(await readFile(written, 'utf8'), 'payload');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('should accept the root of the file system as destDir', async () => {
    mockFetch('payload');
    const { GhFileImporter } = freshRequire('../src/index');
    const dir = await mkdtemp(pathJoin(tmpdir(), 'ghfi-'));
    try {
      const destDir = pathParse(dir).root;
      const expected = pathJoin(dir, 'sub', 'ok.txt');
      const importer = new GhFileImporter({ destDir });
      const written = await importer.importUrl(
        'https://example.com/x',
        pathRelative(destDir, expected)
      );
      assert.strictEqual(written, expected);
      assert.strictEqual(await readFile(written, 'utf8'), 'payload');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('should refuse a parent-directory symlink that leaves destDir', async () => {
    mockFetch('payload');
    const dir = await mkdtemp(pathJoin(tmpdir(), 'ghfi-root-'));
    const outside = await mkdtemp(pathJoin(tmpdir(), 'ghfi-outside-'));
    try {
      await symlink(outside, pathJoin(dir, 'linked'));
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: dir });

      await assert.rejects(
        () => importer.importUrl('https://example.com/x', 'linked/escaped.txt'),
        /symbolic link resolves outside/
      );
      await assert.rejects(() => readFile(pathJoin(outside, 'escaped.txt')));
    } finally {
      await rm(dir, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });

  it('should create no directory outside destDir on the way to refusing', async () => {
    // `mkdir` with `recursive` follows a symlink it meets, so a path checked
    // only after the directories exist has already made some of them in the
    // wrong place. Refusing the write is not enough on its own.
    mockFetch('payload');
    const dir = await mkdtemp(pathJoin(tmpdir(), 'ghfi-root-'));
    const outside = await mkdtemp(pathJoin(tmpdir(), 'ghfi-outside-'));
    try {
      await symlink(outside, pathJoin(dir, 'linked'));
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: dir });

      await assert.rejects(
        () =>
          importer.importUrl(
            'https://example.com/x',
            'linked/deep/escaped.txt'
          ),
        /symbolic link resolves outside/
      );
      assert.deepStrictEqual(await readdir(outside), []);
    } finally {
      await rm(dir, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });

  it('should refuse a final-component symlink', async () => {
    mockFetch('replacement');
    const dir = await mkdtemp(pathJoin(tmpdir(), 'ghfi-root-'));
    const outsideDir = await mkdtemp(pathJoin(tmpdir(), 'ghfi-outside-'));
    const outside = pathJoin(outsideDir, 'target.txt');
    try {
      await writeFile(outside, 'original');
      await symlink(outside, pathJoin(dir, 'linked.txt'));
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: dir });

      // Named rather than left as whatever errno the platform raises: on
      // POSIX the open fails with `ELOOP`, which says nothing about the rule.
      await assert.rejects(
        () => importer.importUrl('https://example.com/x', 'linked.txt'),
        /symbolic link resolves outside/
      );
      assert.strictEqual(await readFile(outside, 'utf8'), 'original');
    } finally {
      await rm(dir, { recursive: true, force: true });
      await rm(outsideDir, { recursive: true, force: true });
    }
  });

  it('should truncate a longer file it overwrites', async () => {
    mockFetch('new');
    const dir = await mkdtemp(pathJoin(tmpdir(), 'ghfi-'));
    try {
      await writeFile(pathJoin(dir, 'x.txt'), 'a much longer original');
      const { GhFileImporter } = freshRequire('../src/index');
      const importer = new GhFileImporter({ destDir: dir });
      const written = await importer.importUrl('https://example.com/x.txt');
      assert.strictEqual(await readFile(written, 'utf8'), 'new');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it(
    'should refuse a file reached through a directory swapped in after the checks',
    {
      skip: process.platform !== 'linux' && 'only Linux names the opened file',
    },
    async () => {
      mockFetch('replacement');
      const dir = await mkdtemp(pathJoin(tmpdir(), 'ghfi-root-'));
      const outsideDir = await mkdtemp(pathJoin(tmpdir(), 'ghfi-outside-'));
      const outside = pathJoin(outsideDir, 'target.txt');
      try {
        await writeFile(outside, 'original');
        const fsPromises = await import('node:fs/promises');
        // Every path check has passed by the time `open` runs. Swapping the
        // parent for a symlink then is the race only the opened file shows.
        const realOpen = fsPromises.open;
        let swapped = false;
        const open: typeof fsPromises.open = async (path, ...rest) => {
          if (!swapped && path === pathJoin(dir, 'sub', 'target.txt')) {
            swapped = true;
            await rename(pathJoin(dir, 'sub'), pathJoin(dir, 'moved'));
            await symlink(outsideDir, pathJoin(dir, 'sub'));
          }
          return realOpen(path, ...rest);
        };
        mock.module('node:fs/promises', {
          [exportsOption]: { ...fsPromises, open },
        });
        const { GhFileImporter } = freshRequire('../src/index');
        const importer = new GhFileImporter({ destDir: dir });

        await assert.rejects(
          () => importer.importUrl('https://example.com/x', 'sub/target.txt'),
          /symbolic link resolves outside/
        );
        assert.strictEqual(swapped, true);
        assert.strictEqual(await readFile(outside, 'utf8'), 'original');
      } finally {
        await rm(dir, { recursive: true, force: true });
        await rm(outsideDir, { recursive: true, force: true });
      }
    }
  );

  it(
    'should not write when the opened file cannot be looked up',
    {
      skip: process.platform !== 'linux' && 'only Linux names the opened file',
    },
    async () => {
      mockFetch('replacement');
      const dir = await mkdtemp(pathJoin(tmpdir(), 'ghfi-root-'));
      try {
        await writeFile(pathJoin(dir, 'target.txt'), 'original');
        const fsPromises = await import('node:fs/promises');
        const readlink: typeof fsPromises.readlink = async () => {
          throw Object.assign(new Error('lookup failed'), { code: 'EACCES' });
        };
        mock.module('node:fs/promises', {
          [exportsOption]: { ...fsPromises, readlink },
        });
        const { GhFileImporter } = freshRequire('../src/index');
        const importer = new GhFileImporter({ destDir: dir });

        await assert.rejects(
          () => importer.importUrl('https://example.com/x', 'target.txt'),
          /lookup failed/
        );
        assert.strictEqual(
          await readFile(pathJoin(dir, 'target.txt'), 'utf8'),
          'original'
        );
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    }
  );
});
