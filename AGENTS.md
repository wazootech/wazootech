# AGENTS.md

The constitution for `wazootech/wazootech`. Short, because the repository is
supposed to stay small.

## What this repository is

A **map**. It points at the repositories that make up the Wazoo Platform and
nothing else. It contains no product code, no build, and no dependencies.

It exists because the organization has enough repositories that "which of these
do I need, and is it still current?" stopped being answerable by reading. This
file is the answer, kept answerable by a scheduled check rather than by anyone's
memory.

## Hard rules

1. **No product code, ever.** If it compiles, ships, or runs, it belongs in a
   child repository. This repository has no `package.json`, no `deno.json`, no
   build step, and no runtime dependencies.
2. **No duplicated documentation.** One link to a repository's own README, never
   a summary of it. If a linked repository's README is wrong, fix it there. A
   copy here becomes a second thing that is wrong.
3. **No prose that duplicates a sibling surface.** Product documentation belongs
   in `docs.wazoo.dev`; positioning and brand belong in `wazoo.dev`. This
   repository links to both and does not restate either.
4. **No new source of truth.** The workspace manifest in the internal harness
   remains the record of what is checked out. This repository is prose and links.
5. **The file cap is nine.** `README.md`, `INSTALL.md`, `AGENTS.md`, `REPOS.md`,
   `VERSION.md`, `.gitattributes`, `scripts/`, `.github/workflows/`. A pull
   request that exceeds the cap must justify the increase in its description, in
   one sentence, explaining why a child repository could not hold the content.
   The cap started at eight; `.gitattributes` is the ninth, because without
   pinned LF endings this repository produces whole-file diffs on prose changes.
6. **Every repository named in `README.md` must be current.** If one is archived
   or renamed, fix it in the same change that archived or renamed it. The weekly
   check will find it eventually; that is the backstop, not the plan.

## Generated files

`REPOS.md` and `VERSION.md` are generated. **Never hand-edit them.** A
hand-edited generated file is reverted by the next run, and the diff hides the
real change.

```sh
node scripts/generate.ts        # rewrite REPOS.md and VERSION.md
node scripts/generate.ts --check # fail if either is out of date (used by CI)
```

The generator reads the organization's repository list through the `gh` CLI. It
requires `gh auth status` to be logged in with read access to the organization.
Versions come from npm. The hand-kept lists live in `scripts/packages.ts`.

The scripts are TypeScript and run directly with `node`, using its built-in
type stripping. That needs Node 22.18 or later (Node 24 on the current
`ubuntu-latest` runner). There is no build step and no dependency to install.

[`.github/workflows/regenerate.yml`](.github/workflows/regenerate.yml) runs the
generator daily and opens or updates a pull request from `map/regenerate` when
anything but the timestamps changed, so versions do not wait on a person.

## The platform release

`PINNED` in `scripts/packages.ts` is the platform release: one exact npm
version of each package. Change it by hand, only to cut a release, and rename
`RELEASE` with it. [`.github/workflows/smoke.yml`](.github/workflows/smoke.yml)
runs `node scripts/smoke.ts` on every pull request and daily. It installs the
set into an empty project, fails if any package resolves to a second copy, and
loads every library on Node.js, Bun and Deno.

## The upkeep workflow is not optional

```sh
node scripts/check-links.ts              # report drift
node scripts/check-links.ts --file-issue # report, and open/update the drift issue
```

Run weekly by [`.github/workflows/links.yml`](.github/workflows/links.yml). It
resolves every `github.com/wazootech/*` link in this repository and classifies
each one:

| Result | Meaning |
| --- | --- |
| `ok` | resolves, not archived, name unchanged |
| `archived` | still resolves, but the repository is frozen |
| `renamed` | resolves under a different name — the link is now a redirect |
| `missing` | does not resolve — 404 or not visible |

The check is **stricter for curated content than for the generated inventory**:
any repository named in `README.md`, `INSTALL.md`, or `AGENTS.md` must be
`ok`, while `REPOS.md` lists archived repositories on purpose and only reports
`missing` and `renamed` there. Without that split the job fires on its first
run over its own archived section, and a radar that cries wolf on day one is a
radar nobody reads.

It also diffs the organization's repository list against `REPOS.md` so **new**
repositories marked with the `wazootech-platform` topic are surfaced, and files the result as a single open issue.

### The workflow needs no credential

The automatic `GITHUB_TOKEN` is enough, because this is a public map: every
repository it inspects is public, and a scoped token reads public repositories
fine. Confirmed on a real run — both steps complete with no secret configured.

An earlier version of this file claimed a `GH_ORG_TOKEN` secret was required,
on the assumption that a scoped token cannot read the organization at all. That
was wrong, and it is the kind of wrong that hides: the requirement was
documented as a hard gate, so the upkeep job looked blocked when it was not.

What the token genuinely cannot do is see *private* repositories, which is why
`generate.ts` does not report how many of them exist. That count used to be in
`REPOS.md`, and it made the workflow's output differ from a maintainer's, so
`--check` reported drift on every push. The number was not reproducible and not
worth publishing.

Both scripts still verify the organization listing is complete before trusting
it. If a token cannot list the organization's public repositories, both exit `2`
naming what they could not see — a radar that cannot fail is worse than no
radar, and a generator that cannot tell it is half-blind is worse than none.

If that workflow is ever removed, this repository becomes a fourth hand-maintained
surface that silently rots — which is what happened to the organization's retired
knowledge base, and the reason it is archived rather than maintained. **If the
check cannot run, delete this repository instead of leaving it stale.**

## Adding a repository to the showcase

Only `README.md`'s platform table is curated, and it stays small on purpose.

1. The repository must be public, not archived, and part of the platform — not a
   tool, template, or experiment that happens to be public.
2. Add one row: link, one line, what it is. No summary of its internals.
3. Add it to `TIER1` in `scripts/packages.ts`. If it publishes a package,
   add it to `PACKAGES` (or `LIBRARIES` for a client inside another
   repository), and to `INSTALL_PACKAGES` if `INSTALL.md` should list it.
4. Give the repository the `wazootech-platform` topic, then run
   `node scripts/generate.ts`. The inventory lists public repositories that
   carry that topic, so the topic is what adds it.

The generator cannot decide what is "platform". A human decides, by adding the
`wazootech-platform` topic to the repository and the row to the curated table; the
generator only keeps the inventory honest.

## Public and private

This repository is public. **No private repository name appears in it** — not in
`README.md`, not in `INSTALL.md`, and not in the generated `REPOS.md`. The
generator filters the inventory to public repositories with the `wazootech-platform`
topic and says nothing further
about the rest, not even how many there are.

If a task requires documenting private repositories, that documentation belongs
in the internal harness, not here.

## When something here is wrong

If a claim in this repository is wrong, the fix is almost never more words here.
It is either a correction in the linked repository, or a link to the right one.
Write the shortest thing that makes the map true.

## Code health

Family-wide rules live in the [wazootech workspace constitution](https://github.com/wazootech/workspace/blob/main/AGENTS.md#code-health-standards); this repo's specifics:

- Before pushing, run `node scripts/generate.ts --check` (the first step of the upkeep workflow).
- `.github/workflows/secret-scan.yml` runs gitleaks on every PR and push to `main`.
- Actions in `.github/workflows/` are pinned to commit SHAs. Renovate config lives at `.github/renovate.json` so the root file cap above is unchanged.
- `.github/CODEOWNERS` assigns `* @EthanThatOneKid`.
- `.github/workflows/code-health.yml` is warn-only: it flags long files and TODO/FIXME without an issue link in `scripts/*.ts`, and never fails the build.
