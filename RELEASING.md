# Releasing

Maintainer-facing notes for publishing the `@openinf/*` packages to npm.

## How versioning works here

All thirteen packages share **one version number**, always. This is Changesets'
[`fixed`](https://github.com/changesets/changesets/blob/main/docs/fixed-packages.md)
mode, configured in [`.changeset/config.json`](.changeset/config.json) as
`"fixed": [["@openinf/*"]]`.

Practically, that means:

- A release bumps **every** package, including ones with no changes. That is
  intentional: nearly every other package here builds on `@openinf/util-core`,
  and a breaking change in it can leak through re-exports to consumers of a
  package that didn't itself change. Independent versioning would signal that as
  a patch bump, which understates the risk.
- The whole group lands on the highest version any member needs. One `major`
  changeset anywhere makes it a major release for all thirteen.
- A package with no changeset naming it still gets bumped, but its generated
  `CHANGELOG.md` entry will be a bare heading with no body. When a release
  genuinely doesn't touch a package, write it a one-line changeset saying so
  rather than shipping an empty entry.

## Day-to-day: recording a change

Changesets are **not** derived from commit messages. They are markdown files you
write, so squashing or rewriting history doesn't affect them.

After making a change that should appear in a release:

```bash
pnpm changeset
```

Answer the prompts (which packages, what bump type, summary), and commit the
generated `.changeset/*.md` file alongside your work. The summary becomes the
changelog entry, so write it for a consumer, not for yourself.

Not every change needs one. Refactors, test-only changes, and CI tweaks
generally don't.

Don't hand-edit any `packages/*/CHANGELOG.md`. Changesets owns those files and
inserts each new version directly beneath the `# @openinf/<name>` title, so
hand-written entries drift downward and end up interleaved with generated ones.
`CHANGELOG.md` is listed in each package's `files`, so it ships to consumers.

To see what a release would currently produce, without changing anything:

```bash
pnpm changeset status --verbose
```

## Cutting a release

The release workflow is **manual only** — it has no push trigger, so merging to
`main` never starts a release. Cutting one is two deliberate runs of the
**Release** workflow from the Actions tab:

1. Merge work with changesets into `main`. Only CI runs.
2. Run **Release**. With changesets pending, it opens a **"📦：version
   packages"** PR: `changeset version` consumes the changeset files, bumps every
   `package.json`, and writes the `CHANGELOG.md`s. Nothing is published.
3. Review that PR — it is the last checkpoint before anything is public. Check
   the version numbers and that each changelog entry reads sensibly.
4. Merge it. Still nothing is published.
5. Run **Release** again. With no changesets left, it publishes the versions
   that are not yet on the registry.

Re-run step 2 whenever new changesets land on `main` and you want the PR
refreshed; it is not updated automatically.

To do it by hand instead:

```bash
pnpm run version-packages   # changeset version + lockfile refresh
# review the diff, then:
pnpm run build
pnpm run release            # pnpm publish, then changeset git-tag
```

Always `pnpm -r publish`, never `changeset publish` or `npm publish`: internal
dependencies use the `workspace:*` protocol, and only pnpm rewrites that into a
real version range when packing. Publishing with npm would ship a literal
`"workspace:*"` dependency that no consumer can install.

After pnpm succeeds, `changeset git-tag` creates missing annotated tags and
writes the `CHANGESETS_OUTPUT` report that the release action reads. That report
is how the action knows to push tags, create GitHub releases, and build the API
artifact; pnpm's console output alone does not tell it anything. A failed
publish must not tag packages, so the commands are joined with `&&`.

On a retry, pnpm skips versions already on the registry, and Changesets skips
tags already present. If publishing succeeded but tagging failed, re-running the
workflow can finish tagging those versions without publishing them again. The
workflow also reconciles a tag whose GitHub release is missing, and every
publish-mode run rebuilds the API artifact. Those idempotent steps cover a
failure after tags were pushed or after packages and releases were complete.

## Publishing the API reference

The [OpenINF portal](https://open.inf.is) publishes this SDK's API reference at
`/docs/sdk/<version>/api/`, rendered in its own documentation layout from the
Markdown TypeDoc generates here. It keeps one directory per release rather than
rebuilding old references from new source, so a link into `3.0.0` still
describes `3.0.0` after `3.1.0` ships.

The publishing run builds that artifact itself, once the packages are on the
registry, and attaches it to the run as **sdk-api-docs**. It contains one
directory named for the release:

```text
3.0.0/
  manifest.json
  docs/
    README.md
    navigation.json
    @openinf/<package>/...
```

`manifest.json` names the release, the commit it was generated from, and where
the Markdown and navigation data sit inside the directory. The portal reads it
to decide what it is being given; it will not import a directory whose manifest
disagrees with its name, nor one whose paths reach outside it.

Handing it over is a separate, deliberate step, the way publishing is. Start the
portal's **SDK API sync** workflow with the ID of the Release run that
published, and it does the three things that step is:

1. Downloads **sdk-api-docs** from that run.
2. Places it in `vendor/sdk-api/`, beside the releases already there. Nothing is
   replaced -- a release adds a version rather than superseding one, and the
   workflow refuses an artifact that would overwrite one.
3. Opens a pull request. The portal's build imports what it finds and fails on
   an artifact it cannot, so the check on that pull request is what confirms the
   reference will render.

Give it a run that actually carries the artifact. Publishing happens before the
documentation is built and attached, so a run can put the packages on the
registry and still fail afterwards, leaving no **sdk-api-docs** for step 1 to
download. The run's own summary is what says whether it is there.

The portal fetches rather than this repository pushing, so nothing here holds a
credential that can write there -- worth keeping, since the job that would have
carried it is the one with publishing rights to the registry.

Nothing makes that step happen, and nothing fails when it is missed: the
packages are published all the same, and the portal goes on serving the
references it already had while the new release has none. Its **SDK API drift**
workflow asks this repository weekly what it has released, and files an issue
there when a release is missing its reference.

Nothing in the artifact is edited by hand at any point. It is generated output,
and the portal validates it as such: it rejects a page it cannot map to a URL,
and a link to a page it is not importing. `pnpm run docs:check` applies those
same rules here, on every pull request, so an artifact that would be refused is
caught long before a release builds it.

A release that publishes no packages -- the run that opens the "Version
packages" PR -- builds no artifact, because there is no release for one to
describe.

## Publishing to JSR

The same packages go on [JSR](https://jsr.io/@openinf), for Deno and for
projects that install from there. It is a workflow of its own, **JSR**, run by
hand from the Actions tab once a release is on npm. A failure there leaves the
npm release alone, and running it again publishes only what is missing.

Run it before the next change lands. While `.changeset/` holds changes for a
release that has not happened, the workflow refuses, since what it published
would not be what npm has under that version.

JSR takes the TypeScript source instead of a build. `pnpm run jsr:build` copies
the packages into `dist/jsr`, with the file extensions and dependency addresses
that JSR asks for, and `deno publish` runs in that copy. Every pull request does
the same with `--dry-run`, which type-checks the source with Deno and refuses an
export whose type JSR could not document.

`deno publish` hands the work to a program of its own, the jsr CLI. The workflow
fixes its version and hash in `JSR_CLI_VERSION` and `JSR_CLI_SHA256`, so change
the two together.

Setting it up is needed once:

1. Create the scope `openinf` at [jsr.io/new](https://jsr.io/new).
2. Create each package in the scope, by its name in `packages/`.
3. In each package's settings, link the repository `OpenINF/sdk`. The workflow
   then proves who it is with a short-lived token, and no secret is stored.

## First-time setup: trusted publishing

Publishing uses npm
[trusted publishing](https://docs.npmjs.com/trusted-publishers) (OIDC) rather
than a long-lived `NPM_TOKEN`. Short-lived, workflow-scoped credentials can't
leak from logs or need rotating.

The `release` script also passes `--provenance`, so each package ships a signed
[provenance attestation](https://docs.npmjs.com/generating-provenance-statements)
linking the tarball to the commit and workflow run that produced it. npm shows a
verified badge for it on the package page.

Two things to know about that flag.

**Provenance requires a public repository.** From a private one the publish
fails outright rather than degrading to an unsigned publish.

**Provenance requires the `repository` URL to match the repository you publish
from.** Both the owner and the repository name have to agree -- a matching org
alone is not enough. Every package declares the value of `REPO_URL` in
[`tools/sync-package-metadata.js`](tools/sync-package-metadata.js), which is the
single place it is defined. Before the first release, confirm that URL is the
repository the release workflow will run in; if it is not, change it there and
re-run `pnpm run sync-metadata` so all thirteen packages stay in step.

Verify it actually landed, rather than assuming:

```bash
npm view @openinf/util --json | grep -A3 attestations
```

Three rules of npm's shape the first release of a package:

- **Trusted publishing is configured per package**, not per organization.
- **A package must already exist on npm before you can configure it.** There's
  no way to pre-authorize a name that has never been published.
- **A new configuration lasts 48 hours** unless a publish succeeds with it.
  After that it
  [expires](https://github.blog/changelog/2026-10-02-unvalidated-npm-trusted-publishing-configurations-now-expire/)
  and has to be deleted and made again. The first publish makes it permanent.

So a new name is claimed with an empty placeholder, and the release itself goes
out from CI. Publishing the release by hand would work too, but a laptop can't
sign provenance, and nobody could check that the package came from here.

Once, for the release that first includes a new package:

1. Run **Release** and merge the "Version packages" PR it opens, as usual.

2. Sign in with an npm account that can publish under the `@openinf` scope and
   has two-factor authentication on. Work outside this repository, whose
   `devEngines` stops npm from running, with npm 11.15 or newer:

   ```bash
   dir=$(mktemp -d) && cd "$dir" && npm login
   ```

3. In the same terminal, claim each new name with a placeholder, and mark it as
   one, so nobody takes it for the package. The release replaces it as `latest`:

   ```bash
   dir=$(mktemp -d) && cd "$dir" && for name in <new-package> <another>; do
     mkdir -p "$name"
     echo "{\"name\":\"@openinf/$name\",\"version\":\"0.0.0\"}" >"$name/package.json"
     echo "Placeholder. The first release replaces it." >"$name/README.md"
     npm publish "./$name" --access public ||
       { echo "Stopped at $name"; break; }
   done
   for name in <new-package> <another>; do
     npm deprecate "@openinf/$name@0.0.0" "Placeholder, use a later version" ||
       { echo "Stopped at $name"; break; }
   done
   ```

   If a loop stops, fix that package and run the loop again from there, until it
   has been through every name.

4. Add a trusted publisher to every package that has none yet. npm asks for a
   second factor at the first one and offers to skip it for the next five
   minutes:

   ```bash
   for name in <package> <another>; do
     npm trust github "@openinf/$name" --repo OpenINF/sdk --file release.yml \
       --allow-publish --yes || { echo "Stopped at $name"; break; }
     sleep 2
   done
   ```

   This one has to reach the last name too: the release publishes every package,
   and fails on one it isn't trusted for.

   The same form is on npmjs.com under package → Settings → Trusted publisher.
   There, give the workflow as `release.yml` and not its full path, leave the
   environment empty, and allow `npm publish`, not only staged publishing.

5. Confirm no `NPM_TOKEN` secret remains configured for the repo. If one exists,
   it may take precedence over OIDC and defeat the point.

6. Within 48 hours, run **Release** again. With no changesets pending, it
   publishes every package, each with its provenance.

After that, both steps run from the Actions tab and no npm credentials live in
CI.

## Before you publish

`prepublishOnly` runs the build for each package, so a broken build can't be
published. Beyond that:

```bash
pnpm run build && pnpm run lint && pnpm run test
```

To inspect exactly what a consumer will receive, without publishing:

```bash
pnpm --filter @openinf/util-text pack
tar -tzf openinf-util-text-*.tgz
```

Worth checking that `dist/` and `src/` are both present, that no `.tsbuildinfo`
crept in, and that `workspace:*` dependencies were rewritten to real versions
inside the packed `package.json`.

`src/` ships deliberately: the generated sourcemaps reference it
(`"sources": ["../../src/index.ts"]`), so without it every published map dangles
and a consumer's debugger can't show the original TypeScript. Nothing resolves
to `src/` at runtime — `main`, `types`, and `exports` all point into `dist/`.

## Notes and gotchas

- **`pnpm-lock.yaml` must be committed** with version bumps. `version-packages`
  runs `pnpm install --lockfile-only` for this reason; CI uses
  `--frozen-lockfile` and will fail if the lockfile is stale.
- **Internal deps publish as exact pins.** `workspace:*` becomes the
  dependency's exact version (`"@openinf/util": "3.0.0"`), not a range. That's
  consistent with `fixed` versioning, but it does mean a consumer installing two
  `@openinf` packages from different releases gets two copies of the shared
  dependency. Switching the specifiers to `workspace:^` would publish caret
  ranges and let consumers dedupe.
- **Prerelease mode** (`changeset pre enter next`) exists for shipping a
  `3.1.0-next.0` line, but it's easy to get wrong — do it on a dedicated branch,
  never on `main`, or it blocks every other merge until you exit.
- **pnpm's version is pinned** in both workflows and in the root
  `package.json`'s `devEngines`. If you bump it, bump all three, and note that
  pnpm had an OIDC publishing regression in the 11.0.x line — verify a publish
  still works after upgrading.
