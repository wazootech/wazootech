// Installs the pinned release (PINNED in packages.ts) into an empty project and
// checks that it is one coherent set: npm resolves it with a single copy of each
// package at its pinned version, every library loads on Node.js, Bun and Deno
// with the same exports, and the CLI starts. Each package's own repository
// checks it in depth; this checks only that the set works together.
//
// Usage: node scripts/smoke.ts (needs npm, bun and deno on the PATH).

import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PINNED, RELEASE } from "./packages.ts";

/** CLI is the one pinned package that is a command, not a library. */
const CLI = "@wazootech/cli";

/** PEERS are what an app brings itself: worlds-kit's React peers. */
const PEERS = ["react@19", "react-dom@19"];

const windows = process.platform === "win32";

function run(command: string, args: string[], cwd: string): string {
  return execFileSync(command, args, { cwd, encoding: "utf8", shell: windows });
}

/** copies lists every installed @wazootech package, nested copies included. */
function copies(folder: string, found: string[] = []): string[] {
  const scope = join(folder, "node_modules", "@wazootech");
  let names: string[] = [];
  try {
    names = readdirSync(scope);
  } catch {
    return found;
  }
  for (const name of names) {
    const dir = join(scope, name);
    const { version } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    found.push(`@wazootech/${name}@${version}`);
    copies(dir, found);
  }
  return found;
}

function checkCopies(project: string): void {
  const found = copies(project).sort();
  const expected = Object.entries(PINNED).map(([n, v]) => `${n}@${v}`).sort();
  if (found.join("\n") !== expected.join("\n")) {
    throw new Error(`Installed set differs from ${RELEASE}:\n${found.join("\n")}`);
  }
}

const PROBE = `
const names = ${JSON.stringify(Object.keys(PINNED).filter((n) => n !== CLI))};
const lines = [];
for (const name of names) {
  const mod = await import(name);
  lines.push(name + ": " + Object.keys(mod).sort().join(","));
}
console.log(lines.join("\\n"));
`;

const RUNTIMES: Record<string, string[]> = {
  node: ["probe.mjs"],
  bun: ["probe.mjs"],
  deno: ["run", "--allow-all", "probe.mjs"],
};

function checkLibraries(project: string): string[] {
  writeFileSync(join(project, "probe.mjs"), PROBE);
  const outputs = Object.entries(RUNTIMES).map(([command, args]) => ({
    command,
    output: run(command, args, project).trim(),
  }));
  const [first, ...rest] = outputs;
  for (const { command, output } of rest) {
    if (output !== first.output) {
      throw new Error(`${command} sees other exports than node:\n${output}`);
    }
  }
  return outputs.map((o) => o.command);
}

function checkCli(project: string): void {
  const bin = join(project, "node_modules", CLI, "bin", "wazoo.js");
  const output = run("node", [bin, "--version"], project).trim();
  if (output !== PINNED[CLI]) throw new Error(`wazoo --version printed ${output}`);
}

const project = mkdtempSync(join(tmpdir(), "wazoo-smoke-"));
try {
  writeFileSync(
    join(project, "package.json"),
    JSON.stringify({ name: "smoke", private: true, type: "module" }),
  );
  const specs = Object.entries(PINNED).map(([n, v]) => `${n}@${v}`);
  run("npm", ["install", "--save-exact", "--no-audit", "--no-fund", ...specs, ...PEERS], project);
  checkCopies(project);
  const runtimes = checkLibraries(project);
  checkCli(project);
  console.log(`${RELEASE}: ${specs.length} packages install as one set; they load on ${runtimes.join(", ")}.`);
} finally {
  rmSync(project, { recursive: true, force: true });
}
