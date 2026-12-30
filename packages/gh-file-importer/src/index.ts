// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

// -----------------------------------------------------------------------------
// Requirements
// -----------------------------------------------------------------------------

import { constants as fsConstants } from 'node:fs';
import {
  lstat,
  mkdir,
  open,
  readlink,
  realpath,
  type FileHandle,
} from 'node:fs/promises';
import {
  basename as pathBasename,
  dirname as pathDirname,
  resolve as pathResolve,
  sep as pathSep,
} from 'node:path';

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
   * Logger used by this instance, for its requests to GitHub too, which it
   * logs at the `debug` level. Takes
   * precedence over {@link GhFileImporterOptions.logLevel}.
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

/**
 * What every entry from GitHub's contents API carries, whatever its type.
 * @since 3.0.0
 * @category Hosts and Implementations
 */
export interface ContentEntry {
  /** The last segment of the entry's path. */
  name: string;
  /** The entry's path from the root of the repository. */
  path: string;
  /** The Git object ID of the entry. */
  sha: string;
  /** Size in bytes. */
  size: number;
  /** The entry in the contents API. */
  url: string;
  /** The entry in the Git database API; `null` for a submodule not on GitHub. */
  git_url: string | null;
  /** The entry's page on GitHub; `null` for a submodule not on GitHub. */
  html_url: string | null;
  /** Where the raw file is served; `null` for a directory or a submodule. */
  download_url: string | null;
  /** The same addresses, as GitHub repeats them under `_links`. */
  _links: {
    self: string;
    git: string | null;
    html: string | null;
  };
}

/**
 * One entry of a directory listing. The contents of a file are not included.
 * @since 3.0.0
 * @category Hosts and Implementations
 */
export interface ContentDirectoryEntry extends ContentEntry {
  /** GitHub lists a submodule here as `'file'`. */
  type: 'dir' | 'file' | 'submodule' | 'symlink';
}

/**
 * A single file entry from GitHub's contents API, as narrowed by
 * {@link isContentFile}.
 * @since 3.0.0
 * @category Hosts and Implementations
 */
export interface ContentFile extends ContentEntry {
  type: 'file';
  /** The encoded contents, empty when `encoding` is `'none'`. */
  content: string;
  /** `'base64'`, or `'none'` for a file larger than 1 MB. */
  encoding: string;
}

/**
 * A symbolic link that does not lead to a file in the same repository.
 * @since 3.0.0
 * @category Hosts and Implementations
 */
export interface ContentSymlink extends ContentEntry {
  type: 'symlink';
  /** The path that the link holds. */
  target: string;
}

/**
 * A Git submodule.
 * @since 3.0.0
 * @category Hosts and Implementations
 */
export interface ContentSubmodule extends ContentEntry {
  type: 'submodule';
  /** The URL that the submodule is cloned from. */
  submodule_git_url: string;
}

/**
 * Whatever GitHub's contents API returns: a file, symlink, submodule, or
 * (when the requested path is a directory) an array of directory entries.
 * @since 3.0.0
 * @category Hosts and Implementations
 */
export type GetContentData =
  ContentDirectoryEntry[] | ContentFile | ContentSubmodule | ContentSymlink;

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
        `omitted, so GitHub uses the repo root directory`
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
        `omitted, so GitHub uses the repo default branch ` +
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

function isWithinDirectory(root: string, candidate: string): boolean {
  // The separator keeps `/tmp/safe-evil` from passing as `/tmp/safe`. Only the
  // root of a file system, such as `/` or `C:\`, already ends with one.
  const prefix = root.endsWith(pathSep) ? root : root + pathSep;
  return candidate === root || candidate.startsWith(prefix);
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

  if (!isWithinDirectory(root, resolved)) {
    throw new InvalidArgValueError(
      'destPath',
      relativePath,
      `is invalid because it resolves outside ${curlyQuote(root)}`
    );
  }

  return resolved;
}

async function makeDirectory(directory: string): Promise<void> {
  // Windows refuses to create the root of a drive, even with `recursive`.
  if (pathDirname(directory) === directory) return;
  await mkdir(directory, { recursive: true });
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

// The last write in line for each file, by device and inode, so that two paths
// to one file wait for each other too.
const lastWrites = new Map<string, Promise<void>>();

/**
 * Replaces what an open file holds, once every earlier call for the same file
 * has finished. Two imports can name one destination, as two URLs that both end
 * in `README.md` do, and overlapping writes would leave a mixture of both.
 * @param handle The open file. It stays open.
 * @param contents The bytes to write, unchanged.
 */
async function replaceContents(
  handle: FileHandle,
  contents: Uint8Array
): Promise<void> {
  const { dev, ino } = await handle.stat({ bigint: true });
  const file = `${dev}:${ino}`;
  const write = async (): Promise<void> => {
    await handle.truncate(0);
    await handle.writeFile(contents);
  };
  // An earlier write that failed is its own caller's to report.
  const turn = (lastWrites.get(file) ?? Promise.resolve()).then(write, write);
  lastWrites.set(file, turn);
  try {
    await turn;
  } finally {
    if (lastWrites.get(file) === turn) lastWrites.delete(file);
  }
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
  await makeDirectory(root);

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

  await makeDirectory(parent);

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

    await replaceContents(handle, contents);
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

// The answers are described above as this version gives them.
const GITHUB_API = 'https://api.github.com';
const GITHUB_API_VERSION = '2022-11-28';

/**
 * Builds the address of a location in GitHub's contents API.
 * @param location The location, with every part checked to be a string.
 * @returns The address.
 * @throws {InvalidArgValueError} if a part of `location` has a segment that is `.`
 * or `..`.
 */
function contentsUrl(location: RepoLocation): URL {
  const { owner, repo, path, ref } = location;
  const encoded = Object.entries({ owner, repo, path }).map(([name, value]) => {
    // An owner or a repository has no slash in its name, so one is encoded.
    const segments = name === 'path' ? (value ?? '').split('/') : [value ?? ''];
    // A URL takes a `.` or `..` as a step to another address, encoded or not,
    // and the access token would be sent there.
    if (segments.some((segment) => segment === '.' || segment === '..')) {
      throw new InvalidArgValueError(
        name,
        value,
        'is invalid because it has a relative segment'
      );
    }
    return segments.map(encodeURIComponent).join('/');
  });
  const [ownerPart, repoPart, pathPart] = encoded;
  const url = new URL(
    `/repos/${ownerPart}/${repoPart}/contents${pathPart ? `/${pathPart}` : ''}`,
    GITHUB_API
  );
  if (ref !== undefined) url.searchParams.set('ref', ref);
  return url;
}

/**
 * What GitHub says went wrong, from the body of an answer that is an error.
 * @param response The answer.
 * @returns GitHub's message, or the status when there is none.
 */
async function messageOf(response: Response): Promise<string> {
  try {
    const { message } = (await response.json()) as { message?: unknown };
    if (typeof message === 'string' && message !== '') return message;
  } catch {
    // Not JSON, which is what a proxy or an outage answers with.
  }
  return `HTTP ${response.status} ${response.statusText}`.trimEnd();
}

// -----------------------------------------------------------------------------
// Public API
// -----------------------------------------------------------------------------

/**
 * Thrown when GitHub answers a request with an error, such as a file that does
 * not exist, a token that is not accepted, or a rate limit that is used up. The
 * message is GitHub's own.
 * @since 3.0.0
 * @category Hosts and Implementations
 * @example
 * ```ts
 * import { GhFileImporter, GhRequestError } from '@openinf/gh-file-importer';
 *
 * const importer = new GhFileImporter({ destDir: './tmp' });
 *
 * try {
 *   await importer.fetchFileText({
 *     owner: 'tc39',
 *     repo: 'proposals',
 *     path: 'no-such-file.md',
 *   });
 * } catch (error) {
 *   if (error instanceof GhRequestError && error.status === 404) {
 *     console.log('There is no such file.');
 *   }
 * }
 * ```
 */
export class GhRequestError extends Error {
  /** The HTTP status GitHub answered with. */
  public readonly status: number;

  /**
   * Creates an instance of GhRequestError.
   * @param message What went wrong.
   * @param status The HTTP status GitHub answered with.
   */
  public constructor(message: string, status: number) {
    super(message);
    this.name = 'GhRequestError';
    this.status = status;
  }
}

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
  readonly #auth: string | undefined;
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

    this.#auth = options.auth ?? process.env['GITHUB_TOKEN'];
  }

  async #request(location: RepoLocation, accept: string): Promise<Response> {
    const url = contentsUrl(location);
    this.log.debug(`GET ${url.href}`);

    const headers: Record<string, string> = {
      accept,
      'user-agent': '@openinf/gh-file-importer',
      'x-github-api-version': GITHUB_API_VERSION,
    };
    if (this.#auth) headers['authorization'] = `Bearer ${this.#auth}`;

    const response = await fetch(url, { headers });
    if (!response.ok) {
      throw new GhRequestError(await messageOf(response), response.status);
    }
    return response;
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
   *  `location` is an empty string, or if any but `ref` has a segment that is
   *  `.` or `..`.
   * @throws {GhRequestError} if GitHub answers with an error.
   */
  public async fetchContent(location: RepoLocation): Promise<GetContentData> {
    validateOwner(location.owner);
    validateRepo(location.repo);
    validateOptionalPath(location.path, this.log);
    validateRef(location.ref, this.log);

    const response = await this.#request(
      location,
      'application/vnd.github+json'
    );
    return (await response.json()) as GetContentData;
  }

  /**
   * Retrieves and decodes a single file's contents as text.
   * @param location The repo location to fetch; `path` is required.
   * @returns The decoded file contents.
   * @throws {InvalidArgTypeError} if `owner`, `repo`, `path`, or `ref` on
   *  `location` is not a string.
   * @throws {InvalidArgValueError} if `owner`, `repo`, `path`, or `ref` on
   *  `location` is an empty string, or if any but `ref` has a segment that is
   *  `.` or `..`.
   * @throws {GhRequestError} if GitHub answers with an error.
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
      // The raw contents are asked for with the same token and ref, so this
      // works for a private repository too.
      const response = await this.#request(
        requestedLocation,
        'application/vnd.github.raw+json'
      );
      return Buffer.from(await response.arrayBuffer());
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
   *  `location` is an empty string, or if any but `ref` has a segment that is
   *  `.` or `..`.
   * @throws {GhRequestError} if GitHub answers with an error.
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
