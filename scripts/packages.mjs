// The hand-kept lists behind VERSION.md and INSTALL.md. Edit these, then
// run node scripts/generate.mjs.

/**
 * TIER1 is the curated showcase in README.md. It is maintained BY HAND on
 * purpose: the generator must never decide what counts as "the platform".
 * Keep in sync with the platform table in README.md.
 */
export const TIER1 = [
  "wazoo-api",
  "worlds-api",
  "wazoo-console",
  "worlds-sdk-ts",
  "worlds-kit",
  "sparql-engine",
  "wazoo-tools",
  "wazoo-cli",
  "worlds-libsql",
  "worlds-sqlite",
  "worlds-postgres",
  "worlds-cloudflare",
  "worlds-indexeddb",
  "docs.wazoo.dev",
  "wazoo.dev",
];

/** PACKAGES maps a platform repository to the npm package published from its root. */
export const PACKAGES = {
  "worlds-sdk-ts": "@wazootech/worlds-sdk",
  "worlds-kit": "@wazootech/worlds-kit",
  "sparql-engine": "@wazootech/sparql-engine",
  "wazoo-tools": "@wazootech/tools",
  "wazoo-cli": "@wazootech/cli",
  "worlds-libsql": "@wazootech/worlds-libsql",
  "worlds-sqlite": "@wazootech/worlds-sqlite",
  "worlds-postgres": "@wazootech/worlds-postgres",
  "worlds-cloudflare": "@wazootech/worlds-cloudflare",
  "worlds-indexeddb": "@wazootech/worlds-indexeddb",
};

/**
 * LIBRARIES are published packages that are not a platform repository's root
 * package: clients inside an API repository (`path` is their folder), and
 * libraries outside the showcase.
 */
export const LIBRARIES = [
  { pkg: "@wazootech/client", repo: "wazoo-api", path: "clients/typescript" },
  { pkg: "@wazootech/worlds-client", repo: "worlds-api", path: "clients/typescript" },
  { pkg: "@wazootech/reasoner", repo: "reasoner", path: null },
];

/**
 * INSTALL_PACKAGES orders INSTALL.md's version table to match its prose:
 * SDK first, then the adapters, then the rest.
 */
export const INSTALL_PACKAGES = [
  "worlds-sdk-ts",
  "worlds-libsql",
  "worlds-sqlite",
  "worlds-postgres",
  "worlds-cloudflare",
  "worlds-indexeddb",
  "sparql-engine",
  "wazoo-tools",
];
