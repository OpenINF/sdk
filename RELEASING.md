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
   that are not yet on the registry, tags them, and creates their GitHub
   releases.

Re-run step 2 whenever new changesets land on `main` and you want the PR
refreshed; it is not updated automatically.

There is no way to publish by hand. A package published from a laptop has no
provenance, so nobody could check where it came from.

### What each job may do

What a job installs can use whatever that job is allowed to do. So the release
is split: a job that installs the dependencies can't publish or sign, and a job
that can do either installs nothing.

| Job                | Installs | May also                   | Does                                           |
| ------------------ | -------- | -------------------------- | ---------------------------------------------- |
| `version`          | yes      | push a branch, open a PR   | opens or updates the "Version packages" PR     |
| `build` / `pack`   | yes      | nothing                    | builds, and packs one tarball for each package |
| `build` / `attest` | no       | sign                       | signs the tarballs' provenance                 |
| `publish`          | no       | publish to npm             | checks the provenance, then publishes          |
| `github-releases`  | no       | push tags, create releases | tags each version and writes its release       |
| `api-docs`         | yes      | nothing                    | builds the API reference                       |

[`tools/release-contract.test.mts`](tools/release-contract.test.mts) fails a
change that breaks this.

The tarballs are packed by pnpm, never npm: internal dependencies use the
`workspace:*` protocol, and only pnpm rewrites that into a real version when
packing. npm then uploads those files as they are, so what is on the registry is
byte for byte what was signed.

### How long it takes

npm scans every version before it serves it. That usually
[takes about five minutes](https://github.blog/changelog/2026-07-28-npm-publish-time-malware-scanning-and-dual-use-metadata/),
and 15 or more at busy times. Until then the version looks unpublished:
`npm view` doesn't find it.

The `publish` job sends a package once npm serves the ones it depends on, so
nobody can install one whose dependencies are missing. The longest chain is
seven packages, so allow about 35 minutes, or two hours at a busy time. The job
says which package it is waiting for. After an hour on one package it fails.

### When a run fails

Choose **Re-run failed jobs** on that run rather than starting a new one. It
picks up the same tarballs, from the same commit, and each step does only what
is missing: a version that npm has is left alone, scanned or not, and so is a
release that exists.

GitHub allows that for 30 days. After that, run **Release** again. If `main` has
moved on, the packages still missing are then built from the newer commit, and
so are the missing tags.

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

## First-time setup: trusted publishing

Publishing uses npm
[trusted publishing](https://docs.npmjs.com/trusted-publishers) (OIDC) rather
than a long-lived `NPM_TOKEN`. Short-lived, workflow-scoped credentials can't
leak from logs or need rotating.

The publish job also passes `--provenance`, so each package ships a signed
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

### The second signature

npm signs its provenance in the job that publishes. The build signs its own
before that, through GitHub, and that one is the stronger claim. It names
[`build-packages.yml`](.github/workflows/build-packages.yml) as the builder, and
that workflow keeps the signing out of reach of the code it builds. Anyone can
hold a published package to it:

```bash
npm pack @openinf/util
gh attestation verify openinf-util-*.tgz --repo OpenINF/sdk \
  --signer-workflow OpenINF/sdk/.github/workflows/build-packages.yml \
  --source-ref refs/heads/main --deny-self-hosted-runners
```

In the terms of [SLSA](https://slsa.dev/spec/v1.2/), npm's provenance alone
meets
[Build Level 2](https://slsa.dev/blog/2026/05/mini-shai-hulud-what-slsa-can-and-cannot-do).
The build's own is made the way GitHub describes for
[Build Level 3](https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/increase-security-rating).
Nobody certifies either level; it is a claim this repository makes and the
command above lets a reader test. Say "Level 3" only of a release that passes
it.

Each GitHub release carries that signature too, as `provenance.intoto.jsonl`.
Pass it to the command above with `--bundle` to check a package without asking
GitHub for it.

Neither signature says that the code is good. A malicious dependency could still
change what the build produces, and the result would be signed. What the split
takes away is its chance to publish or sign something else as us.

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
     until npm view "@openinf/$name@0.0.0" version 2>/dev/null | grep -q .; do
       echo "Waiting for npm to serve $name"
       sleep 15
     done
     npm deprecate "@openinf/$name@0.0.0" "Placeholder, use a later version" ||
       { echo "Stopped at $name"; break; }
   done
   ```

   The second loop waits for npm to finish scanning each placeholder, because
   npm can't deprecate a version that it doesn't serve yet.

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

The release builds every package before it packs one, so a broken build can't be
published. To check a branch the way CI does:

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
- **pnpm's version is pinned** in every workflow that uses it and in the root
  `package.json`'s `devEngines`. If you bump one, bump them all.
- **npm does the publishing**, in the version that comes with Node.js. Trusted
  publishing needs 11.5.1 or newer.
