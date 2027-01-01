# @openinf/gh-file-importer

## 3.2.0

### Patch Changes

- Updated dependencies
  - @openinf/util-object@3.2.0
  - @openinf/util-errors@3.2.0
  - @openinf/util-text@3.2.0

## 3.1.0

### Patch Changes

- d8e956f: Two imports written to the same file at the same time no longer leave
  a mixture of both. Importing two URLs that both end in `README.md` with
  `Promise.all` could do that. The file now holds one of them whole. Give each a
  `destPath` to keep both.
- Updated dependencies
  - @openinf/util-object@3.1.0
  - @openinf/util-errors@3.1.0
  - @openinf/util-text@3.1.0

## 3.0.0

### Major Changes

- a13c5a2: First release from the OpenINF SDK repository.

  **Breaking changes:**

  - Node.js 22.12.0 or newer is required, and the package can only be imported
    from its root. Both `import` and `require` work.
  - The methods that read a repository take one `RepoLocation` object,
    `{ owner, repo, path, ref }`, instead of four arguments. The ones that read
    a URL still take it as a string.
  - Methods have new names:
    - `fetchMetadata` is `fetchContent`
    - `fetchFileContents` is `fetchFileText`
    - `fetchFileContentsFromUrl` is `fetchUrlText`
    - `importContents` is `importFile`
    - `importContentsFromUrl` is `importUrl`
  - `fetchContent` returns what GitHub answered with, which was the `data` of
    the response `fetchMetadata` returned.
  - `importFile` and `importUrl` return the path they wrote to, instead of the
    contents of the file.
  - `octokit` and `options` are no longer public, and Octokit is no longer a
    dependency. An error from GitHub is a `GhRequestError`, which has a `status`
    as Octokit's had.
  - Requests to GitHub are logged at the `debug` level.
  - A download that does not succeed throws, instead of writing the error page
    to disk.

  **Security:**

  - `importFile` and `importUrl` refuse a destination outside `destDir`, whether
    it gets there through `..`, an absolute path or a symbolic link. Use a
    `destDir` that nobody less trusted than you can change while an import runs:
    the README says what a directory swapped at that moment can still do.

  **Fixed:**

  - Files are written byte for byte, so images and other binary files arrive
    intact.
  - Repository files larger than 1 MB can be fetched and imported, up to the 100
    MB that GitHub's API allows.
  - The default file name leaves out the query string and fragment of the URL.
  - Parent directories are created as needed.

  **Added:**

  - `options.auth`, an access token to use instead of the `GITHUB_TOKEN`
    environment variable.
  - A second argument to `importFile` and `importUrl`, the path to write to
    inside `destDir`.
  - `isContentFile`, which tells a file from a directory, a submodule or a
    symbolic link that GitHub does not follow.
  - Types for everything `fetchContent` returns: `GetContentData`,
    `ContentFile`, `ContentDirectoryEntry`, `ContentSymlink` and
    `ContentSubmodule`. Using them does not need `@types/node`.

### Patch Changes

- Updated dependencies [a13c5a2]
  - @openinf/util-errors@3.0.0
  - @openinf/util-object@3.0.0
  - @openinf/util-text@3.0.0
