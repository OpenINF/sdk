# OpenINF SDK

[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/18722/badge)](https://www.bestpractices.dev/projects/18722)

TypeScript type guards, argument validators, and assertions that say in plain
words what they check, and structured errors built from those same words.
Thirteen small packages for the unglamorous parts of TypeScript development.

They are published separately, versioned together, and depend on almost nothing.
The API reference for all of them is on the
[OpenINF portal](https://open.inf.is/docs/sdk/).

## Why another utility suite

Fair question. The honest answer is that these were extracted from working code
rather than designed as a product, and the thing that makes them worth
publishing is one idea, carried consistently:

**A type guard here is also the specification for its own check.**

Every type guard -- a function that narrows `unknown` to a type -- carries an
`expectation` describing what it tests. Assertion helpers and argument
validators read it to build their error messages, so the description and the
check cannot drift apart -- there is only one of them. A predicate that returns
a plain `boolean` narrows nothing, and carries none.

```ts
import { and, isInteger, isPositive } from '@openinf/util';

const isPositiveInteger = and(isInteger, isPositive);

isPositiveInteger(3); // ↪ true
isPositiveInteger(-3); // ↪ false
```

Composition composes the specification too:

```ts
import { assertValue } from '@openinf/assert';
import { and, isInteger, isPositive } from '@openinf/util';

assertValue(and(isInteger, isPositive), -3, 'count');
// ↪ AssertionError: Expected “count” to be an integer and be a positive
//   number but received: -3
```

Which is what makes the validators worth using: the message is derived, not
written by hand at each call site.

```ts
import { validateString } from '@openinf/util';
import { InvalidArgTypeError } from '@openinf/util-errors';

validateString(42, 'name');
// ↪ InvalidArgTypeError [ERR_INVALID_ARG_TYPE]: The “name” argument must be
//   of type “string”. Received type “number” (“42”)
```

Errors are classes, not string codes, so callers can catch by type.

## Packages

| Package                                                  |                                                                                | Exports |
| -------------------------------------------------------- | ------------------------------------------------------------------------------ | ------: |
| [`@openinf/util`](packages/util)                         | Guards, validators, and assertion helpers for every ECMAScript primitive       |     105 |
| [`@openinf/util-types`](packages/util-types)             | Type-related predicates, including exotic and internal-slot detection          |      74 |
| [`@openinf/util-object`](packages/util-object)           | Object utilities -- merge, clone, mixin, omit -- and Fundamental Object guards |      48 |
| [`@openinf/util-array`](packages/util-array)             | Array utilities, and guards for typed arrays                                   |      31 |
| [`@openinf/util-core`](packages/util-core)               | The language types and the guard vocabulary. No dependencies                   |      28 |
| [`@openinf/util-number`](packages/util-number)           | Integers, their sign and ranges, and Number and BigInt objects                 |      24 |
| [`@openinf/assert`](packages/assert)                     | Runtime assertions and comparison guards                                       |      23 |
| [`@openinf/util-errors`](packages/util-errors)           | Error classes modeled on Node.js core error codes                              |      13 |
| [`@openinf/util-string`](packages/util-string)           | Strings and regular expressions: String objects, RegExps, string content       |      13 |
| [`@openinf/util-date`](packages/util-date)               | `Date` objects, whether their time value is valid, and `Temporal` types        |      10 |
| [`@openinf/util-text`](packages/util-text)               | Terminal-friendly text: quoting, color, ellipsis, Markdown                     |      10 |
| [`@openinf/gh-file-importer`](packages/gh-file-importer) | Fetches arbitrary files from remote GitHub repositories                        |       3 |
| [`@openinf/util-md-table`](packages/util-md-table)       | Reads a Markdown table into an array of row objects                            |       1 |

Install only what you need:

```bash
npm install @openinf/util
```

`@openinf/util` re-exports all of `@openinf/util-core`, `@openinf/util-number`,
`@openinf/util-date` and `@openinf/util-string`, so most consumers want it and
nothing else.

If a coding agent writes some of your code, the guide to
[telling your agent about the SDK](https://open.inf.is/docs/sdk/guides/using-it-with-an-agent/)
has lines to paste into `AGENTS.md`.

## Design

None of the thirteen has a third-party runtime dependency. They depend on each
other and nothing else, so installing one brings in no one else's code. Several
packages previously depended on small unmaintained modules; those were
reimplemented in TypeScript and verified against the originals by differential
testing before removal.

The graph is layered, and follows the specification. `util-core` sits at the
bottom with no dependencies at all. It holds the language types and testing
operations of ECMAScript sections 6 and 7.2, and the vocabulary everything else
is written in -- `Guard`, `Validator` and `Tagged`. A package for a chapter of
the specification builds on it: `util-number` for Number and BigInt, `util-date`
for Date, and `util-string` for String and RegExp. Depend on any of them alone
if that is all you need.

Each package builds only on the ones listed above it. The table names the
nearest packages each one builds on, so `util-errors` shows `assert`, which
brings `util-text` and the rest with it. Its `package.json` still lists every
package it imports, because an install that keeps packages apart, as pnpm's
does, lets a package reach only what it declares:

| Package            | Builds on                                                |
| ------------------ | -------------------------------------------------------- |
| `util-core`        | nothing                                                  |
| `util-md-table`    | nothing                                                  |
| `util-array`       | `util-core`                                              |
| `util-date`        | `util-core`                                              |
| `util-number`      | `util-core`                                              |
| `util-string`      | `util-core`                                              |
| `util-object`      | `util-array`                                             |
| `util-text`        | `util-object`                                            |
| `util-types`       | `util-date`, `util-number`, `util-object`, `util-string` |
| `assert`           | `util-text`                                              |
| `util-errors`      | `assert`                                                 |
| `gh-file-importer` | `util-errors`                                            |
| `util`             | `util-errors`, `util-types`                              |

Each package ships a CommonJS build and an ESM build, each with its own types,
behind an `exports` map. A package that resolves correctly from `import` but
hands CJS consumers ESM-only types is a common and near-invisible failure, so CI
checks all four resolution modes against the real packed tarball rather than
trusting the config.

The packages run outside Node.js too. Only `gh-file-importer`, which writes
files, imports a Node.js module. The rest ask the host for `node:util` when it
is there and do without when it is not, so they bundle for a browser as they
are.

Every package sets `sideEffects: false`, and it is true: every top-level
statement was audited. Bundlers can drop what you do not import.

All thirteen share one version. A breaking change in `util-core` can reach a
consumer through re-exports from a package that did not itself change;
independent versioning would report that as a patch bump and understate it.

The packages are stable unless they say otherwise, and follow
[semantic versioning](https://semver.org). Because they share a version, a new
idea cannot announce itself with a `0.x` of its own, so the doc comment does it:
an export marked `@experimental` may change in any release, and one marked
`@deprecated` works until the next major release at the earliest. Editors and
the API reference show both.

## What CI enforces

Every change runs the build, [oxlint](https://oxc.rs) with type-aware rules, and
the full test suite, plus:

- [publint](https://publint.dev) and
  [arethetypeswrong](https://arethetypeswrong.github.io) against packed tarballs
  -- catches packaging faults the build and tests cannot see, because neither
  goes through the published `exports` map
- [knip](https://knip.dev) -- unused files, exports, and dependencies
- [CodeQL](https://codeql.github.com) and
  [OpenSSF Scorecard](https://scorecard.dev)

Releases are published from a manually triggered workflow using npm
[trusted publishing](https://docs.npmjs.com/trusted-publishers), with
[provenance](https://docs.npmjs.com/generating-provenance-statements)
attestations, so no npm token exists in CI. The jobs that install dependencies
can neither publish nor sign, and a tarball ships only if its signature shows
that [one workflow](.github/workflows/build-packages.yml) built it from `main`.
The one long-lived secret is the commit queue's GitHub App key, which it
exchanges for an installation token that expires within the hour. Third-party
actions are pinned to commit SHAs.

## Requirements

Node.js `>=22.12.0`. OpenINF supports the release lines still inside an LTS
window and drops a line when it reaches end of life, so the floor tracks the
[Node.js release schedule](https://nodejs.org/en/about/previous-releases) rather
than the oldest runtime the code happens to work on.

TypeScript 6 or newer. Three packages cannot be consumed with less:
`@openinf/util-date` declares `Temporal`, which no earlier release knows, and
`@openinf/util-types` and `@openinf/util` re-export it. TypeScript 5.9 reads the
other ten today, but nothing holds them to it.

TypeScript 6 knows `Temporal` but does not load it by default. A project that
uses those three packages needs `esnext.temporal`, or all of `esnext`, in its
`lib`; otherwise the compiler reports `Cannot find namespace 'Temporal'` from
inside the package. `@openinf/util-array` names `Float16Array`, as do
`@openinf/util-types` and `@openinf/util` through it; that needs `es2025` or
later in `lib`, or `@types/node` 24 or later installed and `node` in `types`.
`@openinf/util` also refers to Node's `Buffer`, so it needs `@types/node`
installed and `node` in `types`, which TypeScript 6 no longer fills in by
itself. These are all type checks of the package's own declarations, so
`skipLibCheck` silences them instead, at the cost of reading those types as
`any`.

`module` and `moduleResolution` have to be set as a pair, and to one that reads
an `exports` map -- the older `node` resolution mode does not:

- `node16` with `node16`
- `nodenext` with `nodenext`
- `commonjs`, `esnext`, or `preserve` with `bundler`

## Documentation

The API reference for every package is published on the
[OpenINF portal](https://open.inf.is/docs/sdk/), with one reference per release,
so the pages match the version you installed.

It is generated here with [TypeDoc](https://typedoc.org):

```console
pnpm install
pnpm docs:build
pnpm docs:check
```

`docs:build` compiles the workspace before TypeDoc runs, which lets it resolve
the packages' internal dependencies exactly as a consumer does. The generated
Markdown and navigation data land in `docs/api/`; `pnpm docs:serve` opens that
output for local inspection.

The output is Markdown rather than TypeDoc's own HTML because it is read by
something else: the OpenINF portal renders it as the SDK's API reference, in the
portal's own layout. That makes these pages a product artifact with a consumer,
and `docs:check` holds them to what that consumer accepts: every page mappable
to a public URL, and every internal link resolving to a page that is actually
published.

`pnpm docs:artifact` packages the corpus for the portal, with a manifest naming
the release and the commit it came from. A release does this itself; see
[RELEASING.md](RELEASING.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for layout, conventions, and the checks
to run before opening a pull request. Maintainers releasing a version should
read [RELEASING.md](RELEASING.md).

Security issues go through the
[security policy](https://github.com/OpenINF/.github/blob/HEAD/SECURITY.md), not
the public issue tracker.

## License

MIT. See [LICENSE](LICENSE).
