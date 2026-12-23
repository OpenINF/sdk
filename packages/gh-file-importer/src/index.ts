// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// -----------------------------------------------------------------------------
// Requirements
// -----------------------------------------------------------------------------

import { constants as fsConstants } from 'node:fs';
import { lstat, mkdir, open, readlink, realpath } from 'node:fs/promises';
import {
  basename as pathBasename,
  dirname as pathDirname,
  resolve as pathResolve,
  sep as pathSep,
} from 'node:path';

import { Octokit } from '@octokit/rest';
import {
  InvalidArgTypeError,
  InvalidArgValueError,
  InvalidPropertyValueError,
  MissingOptionError,
} from '@openinf/util-errors';
import { hasOwn } from '@openinf/util-object';
import { blueify, curlyQuote, ellipsify, underline } from '@openinf/util-text';

import {
  createLogger,
  isLogLevelName,
  type Logger,
  type LogLevelName,
} from './_internal/console-log-level';

export type { LogLevelName, Logger } from './_internal/console-log-level';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

/**
 * Options for a new {@link GhFileImporter}.
 * @since 3.0.0
 * @category Hosts and Implementations
 */
export interface GhFileImporterOptions {
  /** Directory that imported files are written into. */
  destDir: string;
  /**
   * A GitHub personal access token. Falls back to `process.env.GITHUB_TOKEN`
   * when omitted, so unauthenticated callers still get the usual rate-limit
   * benefit without doing anything -- pass an empty string to force
   * unauthenticated requests instead.
   */
  auth?: string;
  /**
   * Minimum level the built-in logger emits. Defaults to `'info'`. Ignored
   * when {@link GhFileImporterOptions.log} is supplied, since that replaces
   * the built-in logger outright.
   */
  logLevel?: LogLevelName;
  /**
   * Logger used by this instance and handed to Octokit, so its request
   * lifecycle logging flows through it too. Takes precedence over
   * {@link GhFileImporterOptions.logLevel}.
   */
  log?: Logger;
}

/**
 * Identifies a location within a GitHub repository.
 * @since 3.0.0
 * @category Hosts and Implementations
 */
export interface RepoLocation {
  owner: string;
  repo: string;
  path?: string;
  ref?: string;
}

type GetContentParams = NonNullable<
  Parameters<Octokit['repos']['getContent']>[0]
>;
/**
 * The full response from GitHub's contents API, including status and headers.
 * @since 3.0.0
 * @category Hosts and Implementations
 */
export type GetContentResponse = Awaited<
  ReturnType<Octokit['repos']['getContent']>
>;

/**
 * Whatever GitHub's contents API returns: a file, symlink, submodule, or
 * (when the requested path is a directory) an array of directory entries.
 * @since 3.0.0
 * @category Hosts and Implementations
 */
export type GetContentData = GetContentResponse['data'];

/**
 * A single file entry from GitHub's contents API, as narrowed by
 * {@link isContentFile}.
 * @since 3.0.0
 * @category Hosts and Implementations
 */
export type ContentFile = Extract<GetContentData, { type: 'file' }>;

/**
 * Narrows a {@link GetContentData} value to a single file entry.
 *
 * GitHub follows a symlink to a file in the same repository and returns that
 * file, so only a symlink to anything else is reported as a symlink.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @param data The value returned by {@link GhFileImporter.fetchContent}.
 * @returns `true` when `data` describes a single file (not a directory
 *  listing, symlink, or submodule).
 * @example
 * ```ts
 * import { GhFileImporter, isContentFile } from '@openinf/gh-file-importer';
 *
 * const importer = new GhFileImporter({ destDir: './tmp' });
 * const data = await importer.fetchContent({
 *   owner: 'tc39',
 *   repo: 'proposals',
 *   path: 'README.md',
 * });
 *
 * if (isContentFile(data)) {
 *   console.log(data.size); // a single file, not a directory listing
 * }
 * ```
 */
export function isContentFile(data: GetContentData): data is ContentFile {
  return !Array.isArray(data) && data.type === 'file';
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function validateOwner(owner: string): void {
  if (typeof owner !== 'string') {
    throw new InvalidArgTypeError('owner', 'string', owner);
  } else if (owner === '') {
    throw new InvalidArgValueError(
      'owner',
      owner,
      'is invalid because an empty string was provided'
    );
  }
}

function validateRepo(repo: string): void {
  if (typeof repo !== 'string') {
    throw new InvalidArgTypeError('repo', 'string', repo);
  } else if (repo === '') {
    throw new InvalidArgValueError(
      'repo',
      repo,
      'is invalid because an empty string was provided'
    );
  }
}

function validateRequiredPath(path: string): void {
  if (typeof path !== 'string') {
    throw new InvalidArgTypeError('path', 'string', path);
  } else if (path === '') {
    throw new InvalidArgValueError(
      'path',
      path,
      'is invalid because an empty string was provided'
    );
  }
}

function validateOptionalPath(path: string | undefined, log: Logger): void {
  if (path === undefined) {
    log.debug(
      `The ${curlyQuote('path')} argument was missing and has been ` +
        `omitted causing Octokit to use the repo root directory`
    );
  } else if (typeof path !== 'string') {
    throw new InvalidArgTypeError('path', 'string', path);
  } else if (path === '') {
    throw new InvalidArgValueError(
      'path',
      path,
      'is invalid because an empty string was provided'
    );
  }
}

function validateRef(ref: string | undefined, log: Logger): void {
  if (ref === undefined) {
    log.debug(
      `The ${curlyQuote('ref')} argument was missing and has been ` +
        `omitted causing Octokit to use the repo default branch ` +
        `(often ${curlyQuote('main')})`
    );
  } else if (typeof ref !== 'string') {
    throw new InvalidArgTypeError('ref', 'string', ref);
  } else if (ref === '') {
    throw new InvalidArgValueError(
      'ref',
      ref,
      'is invalid because an empty string was provided'
    );
  }
}

/**
 * Resolves `relativePath` against `destDir` and refuses to leave it.
 *
 * `path.resolve` is not a containment check: a `..` segment walks out of
 * `destDir`, and an absolute path discards it entirely. Both would let a
 * caller-supplied filename become an arbitrary file write, so the resolved
 * path is compared against `destDir` before it is returned.
 * @param destDir The directory writes are confined to.
 * @param relativePath The caller-supplied path to resolve within it.
 * @returns The resolved absolute path, guaranteed to be inside `destDir`.
 * @throws {InvalidArgValueError} if the path escapes `destDir`.
 */
function resolveWithinDestDir(destDir: string, relativePath: string): string {
  const root = pathResolve(destDir);
  const resolved = pathResolve(root, relativePath);

  // A path naming the directory itself leaves no file to write. Left to the
  // later checks, it would be refused for its parent being outside `destDir`,
  // which blames a symbolic link that is not there.
  if (resolved === root) {
    throw new InvalidArgValueError(
      'destPath',
      relativePath,
      `is invalid because it resolves to ${curlyQuote(root)} itself`
    );
  }

  // The separator check keeps `/tmp/safe-evil` from passing as `/tmp/safe`.
  if (!resolved.startsWith(root + pathSep)) {
    throw new InvalidArgValueError(
      'destPath',
      relativePath,
      `is invalid because it resolves outside ${curlyQuote(root)}`
    );
  }

  return resolved;
}

function isWithinDirectory(root: string, candidate: string): boolean {
  return candidate === root || candidate.startsWith(root + pathSep);
}

/**
 * The nearest ancestor of a path that exists, resolved through any symlinks.
 *
 * `mkdir` with `recursive` follows a symlink it finds along the way, so asking
 * where a path *would* be created has to happen before anything is created.
 * @param target The path that is about to be made.
 * @returns The physical path of the deepest part of it that exists already.
 */
async function physicalAncestorOf(target: string): Promise<string> {
  let candidate = target;

  for (;;) {
    try {
      return await realpath(candidate);
    } catch {
      const parent = pathDirname(candidate);

      // The root always exists, so this terminates; the guard is for a path
      // shape no filesystem should produce rather than for an expected case.
      if (parent === candidate) return candidate;

      candidate = parent;
    }
  }
}

/**
 * `O_NOFOLLOW` where the platform has it, and zero where it does not.
 *
 * It is POSIX. Windows defines no equivalent, and `undefined` contributes
 * nothing to a bitwise or, so writing the flag inline would quietly turn the
 * final-component check into an ordinary write on that platform. Naming it
 * here is what lets the write say so instead.
 */
const O_NOFOLLOW = fsConstants.O_NOFOLLOW ?? 0;

/**
 * Where an open file descriptor actually leads, on a platform that says.
 *
 * Linux names every open descriptor under `/proc/self/fd`, resolved through
 * every symlink that led to it, so this is the file `open` reached rather
 * than the one its path named when it was checked. Elsewhere, or without a
 * mounted `/proc`, there is nothing to ask and the answer is `undefined`.
 * @param fd The descriptor to look up.
 * @returns The physical path of the open file, or `undefined`.
 */
async function physicalPathOfDescriptor(
  fd: number
): Promise<string | undefined> {
  if (process.platform !== 'linux') return undefined;

  try {
    return await readlink(`/proc/self/fd/${fd}`);
  } catch (error) {
    // Only a system with no `/proc` mounted has nothing to ask. Where it is
    // mounted, a failed lookup leaves the opened file unchecked, so it is
    // passed on rather than read as "nothing to ask".
    const mounted = await lstat('/proc/self/fd').then(
      () => true,
      () => false
    );
    if (mounted) throw error;
    return undefined;
  }
}

// oxlint-disable-next-line no-control-regex -- matching control characters is the point.
const CONTROL_CHARACTER = /[\u0000-\u001f\u007f-\u009f]/g;

/**
 * A URL as it can safely appear in a line of output. Control characters,
 * line breaks and escapes among them, are percent-encoded the way a URL would
 * carry them, so a URL cannot end a log line early, start a forged one, or
 * restyle the terminal it is printed to.
 * @param url The URL as the caller gave it.
 * @returns The URL with every C0 and C1 control character percent-encoded.
 */
function printableUrl(url: string): string {
  return url.replace(
    CONTROL_CHARACTER,
    (character) =>
      `%${character.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`
  );
}

/**
 * Writes a file, confined to `destDir` at every step.
 *
 * {@link resolveWithinDestDir} rejects `..` and absolute paths, which settles
 * what the path says. What it resolves to is a separate question, since a
 * symlink anywhere along it can lead out of the directory, so the physical
 * path is checked as well: once before anything is created, because `mkdir`
 * follows symlinks and would otherwise make directories outside `destDir`
 * before being told not to, and once after, in case the tree changed in
 * between. `O_NOFOLLOW` applies the same rule to the final component.
 *
 * Those checks are of paths, and a directory swapped for a symlink after the
 * last of them still redirects the `open`. So the file is opened without
 * truncating it, and, where the platform can say which file a descriptor
 * reached (Linux), that file is checked too before a byte of it changes. A
 * swap that wins the race there costs at most an empty file created outside
 * `destDir`. Where the platform cannot say, `destDir` has to be a tree that
 * nobody less trusted than the caller can change while an import runs.
 * @param destDir The directory writes are confined to.
 * @param relativePath The caller-supplied path to resolve within it.
 * @param contents The bytes to write, unchanged.
 * @returns The absolute path of the written file.
 */
async function writeWithinDestDir(
  destDir: string,
  relativePath: string,
  contents: Uint8Array
): Promise<string> {
  const filepath = resolveWithinDestDir(destDir, relativePath);
  const parent = pathDirname(filepath);
  const root = pathResolve(destDir);

  // The destination is made before it is resolved, because `realpath` of a
  // directory that does not exist yet is an `ENOENT`, and importing into a
  // fresh directory is the ordinary case. Creating the root is not an escape
  // from it: `destDir` is the boundary the caller chose, not a path derived
  // from the response.
  await mkdir(root, { recursive: true });

  const physicalRoot = await realpath(root);

  const refuse = (): never => {
    throw new InvalidArgValueError(
      'destPath',
      relativePath,
      `is invalid because a symbolic link resolves outside ${curlyQuote(
        physicalRoot
      )}`
    );
  };

  if (!isWithinDirectory(physicalRoot, await physicalAncestorOf(parent))) {
    refuse();
  }

  await mkdir(parent, { recursive: true });

  if (!isWithinDirectory(physicalRoot, await realpath(parent))) refuse();

  // Where the flag is missing there is nothing to stop `open` following a
  // symlink in the final component, so the link is looked for instead. That
  // is a check rather than a guarantee -- it can go stale between the two
  // calls -- but a check is what the platform leaves room for.
  if (O_NOFOLLOW === 0) {
    const existing = await lstat(filepath).catch(() => null);

    if (existing?.isSymbolicLink() === true) refuse();
  }

  const handle = await open(
    filepath,
    fsConstants.O_CREAT | fsConstants.O_WRONLY | O_NOFOLLOW,
    0o666
  ).catch((error: unknown) => {
    // What `O_NOFOLLOW` reports when the final component is a symlink. On its
    // own it reaches the caller as a bare errno, which says nothing about the
    // rule it broke.
    if ((error as NodeJS.ErrnoException).code === 'ELOOP') refuse();

    throw error;
  });

  try {
    const opened = await physicalPathOfDescriptor(handle.fd);

    if (opened !== undefined && !isWithinDirectory(physicalRoot, opened)) {
      refuse();
    }

    await handle.truncate(0);
    await handle.writeFile(contents);
  } finally {
    await handle.close();
  }

  return filepath;
}

function validateUrl(url: string): void {
  if (typeof url !== 'string') {
    throw new InvalidArgTypeError('url', 'string', url);
  } else if (url.length === 0) {
    throw new InvalidArgValueError(
      'url',
      url,
      'is invalid because an empty string was provided'
    );
  }
}

// -----------------------------------------------------------------------------
// Public API
// -----------------------------------------------------------------------------

/**
 * Fetches files from GitHub repositories and writes them to a local
 * directory.
 * @since 1.0.0
 * @category Hosts and Implementations
 * @example
 * ```ts
 * import { GhFileImporter } from '@openinf/gh-file-importer';
 *
 * const importer = new GhFileImporter({ destDir: './tmp' });
 *
 * await importer.importFile({
 *   owner: 'tc39',
 *   repo: 'proposals',
 *   path: 'README.md',
 * });
 * ```
 */
export class GhFileImporter {
  readonly #octokit: Octokit;
  readonly #destDir: string;
  public readonly log: Logger;

  /**
   * Creates an instance of GhFileImporter.
   * @param options The options object.
   * @throws {InvalidArgTypeError} if `options.destDir` is not a string.
   * @throws {InvalidPropertyValueError} if `options.destDir` is an empty
   *  string.
   * @throws {MissingOptionError} if `options.destDir` is omitted.
   */
  public constructor(options: GhFileImporterOptions) {
    if (!hasOwn(options, 'destDir')) {
      throw new MissingOptionError('destDir');
    } else if (typeof options.destDir !== 'string') {
      throw new InvalidArgTypeError(
        'options.destDir',
        'string',
        options.destDir
      );
    } else if (options.destDir.length === 0) {
      throw new InvalidPropertyValueError(
        'options',
        'destDir',
        options.destDir,
        'is invalid because an empty string was provided'
      );
    }

    if (options.logLevel !== undefined && !isLogLevelName(options.logLevel)) {
      throw new InvalidPropertyValueError(
        'options',
        'logLevel',
        options.logLevel,
        'is invalid because it does not name a log level'
      );
    }

    this.#destDir = options.destDir;
    this.log =
      options.log ?? createLogger({ level: options.logLevel ?? 'info' });

    // Octokit's logger interface (debug/info/warn/error) is a subset of
    // Logger, so handing it ours routes its request lifecycle logging
    // through the same place as this package's own messages.
    const auth = options.auth ?? process.env['GITHUB_TOKEN'];
    this.#octokit = auth
      ? new Octokit({ auth, log: this.log })
      : new Octokit({ log: this.log });
  }

  /**
   * Retrieves the raw contents API response for a repo location: a file,
   * symlink, submodule, or (when `path` names a directory) an array of
   * directory entries.
   * @see [Get repository content](https://docs.github.com/en/rest/repos/contents#get-repository-content) in the GitHub REST API documentation
   * @param location The repo location to fetch.
   * @returns The file, symlink, submodule, or directory-listing data GitHub
   *  returns for `location`.
   * @throws {InvalidArgTypeError} if `owner`, `repo`, `path`, or `ref` on
   *  `location` is not a string.
   * @throws {InvalidArgValueError} if `owner`, `repo`, `path`, or `ref` on
   *  `location` is an empty string.
   */
  public async fetchContent(location: RepoLocation): Promise<GetContentData> {
    validateOwner(location.owner);
    validateRepo(location.repo);
    validateOptionalPath(location.path, this.log);
    validateRef(location.ref, this.log);

    const params: Partial<GetContentParams> = {
      owner: location.owner,
      repo: location.repo,
    };
    if (location.path !== undefined) params.path = location.path;
    if (location.ref !== undefined) params.ref = location.ref;

    // Octokit's types require `path`, but the REST API treats an omitted
    // path as the repo root -- the behavior this method deliberately allows.
    const res = await this.#octokit.repos.getContent(
      params as GetContentParams
    );
    return res.data;
  }

  /**
   * Retrieves and decodes a single file's contents as text.
   * @param location The repo location to fetch; `path` is required.
   * @returns The decoded file contents.
   * @throws {InvalidArgTypeError} if `owner`, `repo`, `path`, or `ref` on
   *  `location` is not a string.
   * @throws {InvalidArgValueError} if `owner`, `repo`, `path`, or `ref` on
   *  `location` is an empty string.
   * @throws {Error} if `path` resolves to a directory, a submodule, or a
   *  symlink that GitHub does not follow, instead of a file.
   */
  public async fetchFileText(
    location: RepoLocation & { path: string }
  ): Promise<string> {
    return (await this.#fetchFileBytes(location)).toString('utf-8');
  }

  // The file exactly as stored. Decoding is left to whoever needs text, since
  // a file that is not UTF-8 would not survive the round trip.
  async #fetchFileBytes(
    location: RepoLocation & { path: string }
  ): Promise<Buffer> {
    const { owner, repo, path, ref } = location;
    validateRequiredPath(path);
    const requestedLocation = {
      owner,
      repo,
      path,
      ...(ref === undefined ? {} : { ref }),
    };
    const data = await this.fetchContent(requestedLocation);
    if (!isContentFile(data)) {
      throw new Error(`${curlyQuote(path)} did not resolve to a file`);
    }
    if (data.encoding === 'none') {
      // GitHub omits the encoded body for files between 1 and 100 MB.
      // Fetch raw contents through the same client to retain authentication
      // and the caller's ref, including when the repository is private.
      const response = await this.#octokit.repos.getContent({
        ...requestedLocation,
        headers: { accept: 'application/vnd.github.raw+json' },
        request: { parseSuccessResponseBody: false },
      });
      // Octokit's endpoint type describes JSON metadata even when parsing
      // is disabled and data is the response's byte stream.
      const body = response.data as unknown as ReadableStream<Uint8Array>;
      return Buffer.from(await new Response(body).arrayBuffer());
    }
    return Buffer.from(data.content, data.encoding as BufferEncoding);
  }

  /**
   * Fetches the text contents of an arbitrary URL (not necessarily hosted on
   * GitHub, and not authenticated).
   * @param url The URL to fetch.
   * @returns The fetched body text.
   * @throws {InvalidArgTypeError} if `url` is not a string.
   * @throws {InvalidArgValueError} if `url` is an empty string.
   * @throws {Error} if the server returns a non-success HTTP status.
   */
  public async fetchUrlText(url: string): Promise<string> {
    return (await this.#fetchUrl(url)).text();
  }

  // The successful response with its body unread, so a caller can take it as
  // text or as the bytes the server sent.
  async #fetchUrl(url: string): Promise<Response> {
    validateUrl(url);

    this.log.info(
      `${ellipsify(
        `Download of ${blueify(underline(printableUrl(url)))} has started`
      )}`
    );

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(
        `Download of ${curlyQuote(printableUrl(url))} failed with HTTP ${response.status}` +
          (response.statusText === '' ? '' : ` ${response.statusText}`)
      );
    }
    return response;
  }

  /**
   * Fetches a single repo file and writes it under `destDir`, preserving
   * `path`'s directory structure (creating parent directories as needed)
   * unless `destPath` overrides where it's written.
   * @param location The repo location to fetch; `path` is required.
   * @param destPath An optional path (relative to `destDir`) to write to
   *  instead of `location.path`.
   * @returns The absolute path the file was written to.
   * @throws {InvalidArgTypeError} if `owner`, `repo`, `path`, or `ref` on
   *  `location` is not a string.
   * @throws {InvalidArgValueError} if `owner`, `repo`, `path`, or `ref` on
   *  `location` is an empty string.
   * @throws {Error} if `location.path` resolves to a directory, a submodule, or
   *  a symlink that GitHub does not follow, instead of a file.
   */
  public async importFile(
    location: RepoLocation & { path: string },
    destPath?: string
  ): Promise<string> {
    const contents = await this.#fetchFileBytes(location);
    return writeWithinDestDir(
      this.#destDir,
      destPath ?? location.path,
      contents
    );
  }

  /**
   * Fetches an arbitrary URL and writes it under `destDir`.
   * @param url The URL to fetch.
   * @param destPath An optional path (relative to `destDir`) to write to
   *  instead of the URL's basename.
   * @returns The absolute path the file was written to.
   * @throws {InvalidArgTypeError} if `url` is not a string.
   * @throws {InvalidArgValueError} if `url` is an empty string.
   */
  public async importUrl(url: string, destPath?: string): Promise<string> {
    validateUrl(url);

    let relativePath = destPath;

    if (relativePath === undefined) {
      const { pathname } = new URL(url);

      // A pathname ending in a separator names a directory, and `basename`
      // answers with the directory's own name rather than nothing, so
      // `/releases/` would be written as a file called `releases`. There is no
      // filename in the URL to take, which is the same situation as `/`.
      if (pathname.endsWith('/')) {
        throw new InvalidArgValueError(
          'url',
          url,
          'is invalid because its pathname names a directory'
        );
      }

      relativePath = pathBasename(pathname);
    }

    if (relativePath === '') {
      throw destPath === undefined
        ? new InvalidArgValueError(
            'url',
            url,
            'is invalid because its pathname does not contain a filename'
          )
        : new InvalidArgValueError(
            'destPath',
            destPath,
            'is invalid because an empty string was provided'
          );
    }

    const response = await this.#fetchUrl(url);
    const contents = new Uint8Array(await response.arrayBuffer());
    return writeWithinDestDir(this.#destDir, relativePath, contents);
  }
}
