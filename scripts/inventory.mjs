// Renders REPOS.md, the public inventory, for scripts/generate.mjs.

import { BANNER } from "./versions.mjs";

const OWNER = "wazootech";

const cell = (value) => String(value ?? "").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();

/** renderRepos renders REPOS.md from the organization listing, public repositories only. */
export function renderRepos(repos) {
  const publicRepos = repos.filter((r) => !r.private);
  const current = publicRepos.filter((r) => !r.archived).sort((a, b) => a.name.localeCompare(b.name));
  const archived = publicRepos.filter((r) => r.archived).sort((a, b) => a.name.localeCompare(b.name));

  const table = (rows) =>
    [
      "| Repository | What it is |",
      "| --- | --- |",
      ...rows.map(
        (r) =>
          `| [${r.name}](https://github.com/${OWNER}/${r.name}) | ${
            cell(r.description) || "_(no description)_"
          } |`,
      ),
    ].join("\n");

  return `${BANNER}
<!-- generated-at: ${new Date().toISOString()} -->

# Repository inventory

Every public repository in the \`${OWNER}\` organization: **${current.length} current**,
**${archived.length} archived**. Generated from the organization, so it is never
out of date by neglect.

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
