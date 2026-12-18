#!/usr/bin/env node
// Generates REPOS.md and VERSION.md. Never hand-edit the output.
//
//   node scripts/generate.ts           rewrite both files
//   node scripts/generate.ts --check   exit 0 either way; drift is a tracked
//                                       state (the drift issue owns it), and
//                                       a nonzero exit means THIS RADAR broke
//
// Exit codes:  0 = current, or stale-but-tracked   1 = crashed
//              2 = cannot read the organization
//
// The "2" case matters. A token scoped to this repository alone cannot see the
// rest of the organization, and without the preflight below that would be
// reported as 52 missing repositories — a false alarm that would train everyone
// to ignore this job. Fail loudly instead.
// Design note: this records only facts that change RARELY — repository name,
// description, archive status, published package version. It deliberately does
// not record commit SHAs or last-push dates: those change constantly, which
// would make --check fail daily and train everyone to ignore the signal.

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { renderRepos } from "./inventory.ts";
import type { Repo } from "./packages.ts";
import { INSTALL_BEGIN, INSTALL_END, renderInstallTable, renderVersion } from "./versions.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OWNER = "wazootech";
const TIMESTAMP = /^<!-- generated-at: .*-->$/m;
// Repositories the curated map depends on. Their absence means the listing
// itself is truncated, not that the organization lost repositories.
const ORG_SENTINELS = ["wazoo-api", "worlds-api", "docs.wazoo.dev"];

function gh(args: string[]): string {
  try {
    return execFileSync("gh", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (error) {
    throw new Error(`gh ${args.join(" ")} failed: ${describeError(error)}`);
  }
}

/** describeError prefers a failed command's stderr, then its message. */
function describeError(error: unknown): string {
  const e = error as { stderr?: unknown; message?: unknown } | null;
  return e?.stderr?.toString().trim() || String(e?.message ?? error);
}

function ghJson(args: string[]): unknown {
  return JSON.parse(gh(args));
}

async function listRepos(): Promise<Repo[]> {
  const all: Repo[] = [];
  for (let page = 1; ; page++) {
    const batch = ghJson([
      "api",
      `orgs/${OWNER}/repos?per_page=100&page=${page}&type=all`,
    ]);
    if (!Array.isArray(batch) || batch.length === 0) break;
    all.push(...(batch as Repo[]));
    if (batch.length < 100) break;
  }
  return all;
}

/**
 * Refuse to generate from a partial view of the organization.
 *
 * Note what is *not* a sufficient test: reading a single public repository.
 * Any token can do that, including a `GITHUB_TOKEN` scoped to this repository.
 * The capability that actually matters is the ability to *list* the
 * organization, which such a token cannot do — it returns this repository and
 * little else. So the listing itself is the sentinel: if repositories the
 * curated map depends on are absent from it, the list is truncated.
 */
function requireCompleteOrgListing(repos: readonly Repo[]): void {
  const names = new Set(repos.map((r) => r.name));
  const absent = ORG_SENTINELS.filter((n) => !names.has(n));
  if (absent.length === 0) return;

  console.error(
    `The organization listing is incomplete: ${absent.map((n) => `${OWNER}/${n}`).join(", ")}\n` +
      `not present. ${repos.length} repositories were visible, which is not the whole\n` +
      "organization. Generating from a partial view would produce an inventory\n" +
      "missing most of the platform, and --check would then blame the committed\n" +
      "file for being stale.\n\n" +
      "Fix: use a token that can list the organization's public repositories\n" +
      "(the automatic GITHUB_TOKEN can; GH_ORG_TOKEN overrides it).",
  );
  process.exit(2);
}


/**
 * Replace (or seed) the generated region in INSTALL.md. Everything outside
 * the markers is handwritten and untouched.
 */
function applyInstallTable(content: string, table: string): string {
  const begin = content.indexOf(INSTALL_BEGIN);
  const end = content.indexOf(INSTALL_END);
  if (begin !== -1 && end !== -1) {
    return content.slice(0, begin) + table + content.slice(end + INSTALL_END.length);
  }
  if (begin !== -1 || end !== -1) {
    throw new Error("INSTALL.md has only one of the two versions-table markers");
  }
  // No markers yet: seed them in place of the first fenced table after the
  // "Or via CDN" section by appending at the end of the file is wrong —
  // instead, require the markers to exist. The one-time seeding is done by
  // hand in the same PR that adds generator support.
  throw new Error(
    "INSTALL.md is missing the versions-table markers; add them in the same change",
  );
}

async function main() {
  const check = process.argv.includes("--check");
  const repos = await listRepos();
  requireCompleteOrgListing(repos);
  const installPath = join(ROOT, "INSTALL.md");
  let installContent = "";
  try {
    installContent = readFileSync(installPath, "utf8");
  } catch {
    throw new Error("INSTALL.md not found");
  }
  const installTable = await renderInstallTable(repos);
  const outputs: [string, string][] = [
    ["REPOS.md", renderRepos(repos)],
    ["VERSION.md", await renderVersion(repos)],
    ["INSTALL.md", applyInstallTable(installContent, installTable)],
  ];

  let stale = 0;
  for (const [name, content] of outputs) {
    const path = join(ROOT, name);
    if (!check) {
      writeFileSync(path, content, "utf8");
      console.log(`wrote ${name}`);
      continue;
    }
    let existing = "";
    try {
      existing = readFileSync(path, "utf8");
    } catch {
      /* missing file counts as stale */
    }
    // The timestamp is the only intentionally volatile line.
    if (existing.replace(TIMESTAMP, "") !== content.replace(TIMESTAMP, "")) {
      console.error(`stale: ${name} — run: node scripts/generate.ts`);
      stale++;
    }
  }

  if (check) {
    if (stale > 0) {
      // Drift is a tracked state, not a failure: check-links.ts --file-issue
      // delivers the signal to the drift issue, so exiting nonzero here would
      // paint every drift Monday red and bury the run where the radar actually
      // breaks. An exit code should mean "this tool is broken", not "the world
      // changed in a way the tool exists to report".
      console.error(
        `\nDRIFT: ${stale} generated file(s) out of date — tracked by the drift issue; run: node scripts/generate.ts`,
      );
      process.exit(0);
    }
    console.log("generated files are up to date");
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
