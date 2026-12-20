// Renders REPOS.md, the public inventory, for scripts/generate.ts.

import { MOVED, PLATFORM_TOPIC, isPlatformRepo, movedTo, type Repo } from "./packages.ts";
import { BANNER } from "./versions.ts";

const OWNER = "wazootech";

/** Entry is one inventory row, from a repository or from a package that moved into one. */
interface Entry {
  name: string;
  archived: boolean;
  row: string;
}

const cell = (value: unknown): string => String(value ?? "").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();

/** renderRepos renders REPOS.md: public repositories with PLATFORM_TOPIC, plus MOVED packages. */
export function renderRepos(repos: readonly Repo[]): string {
  const publicRepos = repos.filter((r) => !r.private && isPlatformRepo(r));
  const byName = new Map(repos.map((r) => [r.name, r]));

  // Former repositories that moved into another repository stay listed under
  // their old names, linked to their new directory and following the state of
  // the repository that holds them. They are not counted as repositories.
  const entries: Entry[] = publicRepos.map((r) => ({
    name: r.name,
    archived: r.archived,
    row: `| [${r.name}](https://github.com/${OWNER}/${r.name}) | ${
      cell(r.description) || "_(no description)_"
    } |`,
  }));
  let movedCount = 0;
  for (const [name, moved] of Object.entries(MOVED)) {
    if (!movedTo(name, repos)) continue;
    const host = byName.get(moved.repo);
    if (!host || host.private) continue;
    movedCount++;
    entries.push({
      name,
      archived: host.archived,
      row: `| [${name}](https://github.com/${OWNER}/${moved.repo}/tree/main/${moved.path}) | ${
        cell(moved.description) || "_(no description)_"
      } |`,
    });
  }
  const byEntryName = (a: Entry, b: Entry): number => a.name.localeCompare(b.name);
  const current = entries.filter((e) => !e.archived).sort(byEntryName);
  const archived = entries.filter((e) => e.archived).sort(byEntryName);
  const currentRepos = publicRepos.filter((r) => !r.archived).length;
  const archivedRepos = publicRepos.filter((r) => r.archived).length;

  const table = (rows: readonly Entry[]): string =>
    ["| Repository | What it is |", "| --- | --- |", ...rows.map((e) => e.row)].join("\n");

  const movedNote =
    movedCount === 0
      ? ""
      : "\nRows that link into another repository are packages that moved there; they\nkeep their former repository names and are not counted above.\n";

  return `${BANNER}
<!-- generated-at: ${new Date().toISOString()} -->

# Repository inventory

Public repositories in the \`${OWNER}\` organization marked with the
\`${PLATFORM_TOPIC}\` topic: **${currentRepos} current**, **${archivedRepos} archived**.
Only platform repositories belong in this map. A repository joins the inventory
when it gets the topic, and leaves it when the topic is removed. Generated from
the organization, so it is never out of date by neglect.
${movedNote}
Private repositories are omitted — this is a public map.

The count of them is deliberately absent. How many private repositories exist is
both unnecessary to a reader and not reproducible: it depends on whether the
generating credential can see private repositories at all, so the file would
differ between a maintainer's token and the workflow's, and \`--check\` would
report drift that does not exist.

The curated view of the platform — the ones worth reading first — is the table in
[README.md](README.md).

## Current (${current.length})

${table(current)}

## Archived (${archived.length})

Frozen. Linked for history, not for use.

${table(archived)}
`;
}
