// The hand-kept lists behind VERSION.md and INSTALL.md. Edit these, then
// run node scripts/generate.ts.

/** Repo is the subset of a GitHub repository object the map scripts read. */
export interface Repo {
  name: string;
  description: string | null;
  private: boolean;
  archived: boolean;
  isEmpty?: boolean;
  /** Repository topics. The organization listing includes them. */
  topics?: string[];
}

/**
 * PLATFORM_TOPIC marks a repository as part of the Wazoo/Worlds platform.
 * REPOS.md lists the public repositories that carry it, and nothing else.
 * The organization has no custom properties, so a repository topic is the
 * marker: it is set on the repository itself and readable by any token that
 * can list the organization's public repositories.
 */
export const PLATFORM_TOPIC = "wazootech-platform";

/** isPlatformRepo is true when a repository carries PLATFORM_TOPIC. */
export function isPlatformRepo(repo: Repo): boolean {
  return repo.topics?.includes(PLATFORM_TOPIC) ?? false;
}

/**
 * TIER1 is the curated showcase in README.md. It is maintained BY HAND on
 * purpose: the generator must never decide what counts as "the platform".
 * Keep in sync with the platform table in README.md.
 */
export const TIER1: readonly string[] = [
  "wazoo-api",
  "worlds-api",
  "wazoo-console",
  "worlds-sdk-ts",
  "worlds-kit",
  "sparql-engine",
  "wazoo-tools",
  "wazoo-cli",
  "worlds-sqlite",
  "worlds-cloudflare",
  "docs.wazoo.dev",
  "wazoo.dev",
];

/** PACKAGES maps a platform repository to the npm package published from its root. */
export const PACKAGES: Readonly<Record<string, string>> = {
  "worlds-sdk-ts": "@wazootech/worlds-sdk",
  "worlds-kit": "@wazootech/worlds-kit",
  "sparql-engine": "@wazootech/sparql-engine",
  "wazoo-tools": "@wazootech/tools",
  "wazoo-cli": "@wazootech/cli",
  "worlds-sqlite": "@wazootech/worlds-sqlite",
  "worlds-cloudflare": "@wazootech/worlds-cloudflare",
};

/** Moved is where a former repository lives now: a directory inside another repository. */
export interface Moved {
  repo: string;
  path: string;
  /** The former repository's description, kept for REPOS.md. */
  description: string;
}

/**
 * MOVED lists platform parts that were repositories and now live as packages
 * inside another repository. The map keeps each one's former repository name as
 * the link text and points it at the package directory, as #37 did by hand.
 * `description` is the former repository's description, kept for REPOS.md.
 * A listed name that is a repository in the organization again is treated as
 * that repository.
 */
export const MOVED: Readonly<Record<string, Moved>> = {
  "wazoo-tools": {
    repo: "worlds-sdk-ts",
    path: "packages/tools",
    description: "AI SDK tools and integration for Wazoo and Worlds knowledge graphs.",
  },
  "worlds-sqlite": {
    repo: "worlds-sdk-ts",
    path: "packages/sqlite",
    description: "node:sqlite durable backend for RDF/JS Store and @wazootech/worlds-sdk",
  },
  "worlds-cloudflare": {
    repo: "worlds-sdk-ts",
    path: "packages/cloudflare",
    description:
      "D1-based durable backend for RDF/JS Store and @wazootech/worlds-sdk (Cloudflare Workers)",
  },
};

/** movedTo returns where a former repository lives now, or null if it is still one. */
export function movedTo(name: string, repos: readonly Repo[]): Moved | null {
  if (repos.some((r) => r.name === name)) return null;
  return MOVED[name] ?? null;
}

/** Library is a published package that is not a platform repository's root package. */
export interface Library {
  pkg: string;
  repo: string;
  /** The folder inside `repo`, or null when the package is the repository root. */
  path: string | null;
}

/**
 * LIBRARIES are published packages that are not a platform repository's root
 * package: clients inside an API repository (`path` is their folder), and
 * libraries outside the showcase.
 */
export const LIBRARIES: readonly Library[] = [
  { pkg: "@wazootech/client", repo: "wazoo-api", path: "clients/typescript" },
  { pkg: "@wazootech/worlds-client", repo: "worlds-api", path: "clients/typescript" },
  { pkg: "@wazootech/reasoner", repo: "reasoner", path: null },
];

/**
 * INSTALL_PACKAGES orders INSTALL.md's version table to match its prose:
 * SDK first, then the adapters, then the rest.
 */
export const INSTALL_PACKAGES: readonly string[] = [
  "worlds-sdk-ts",
  "worlds-sqlite",
  "worlds-cloudflare",
  "sparql-engine",
  "wazoo-tools",
];

/** RELEASE is the name of the pinned platform release that VERSION.md records. */
export const RELEASE = "alpha.1";

/**
 * PINNED is the platform release: one exact npm version of each package, tested
 * together by scripts/smoke.ts. Edit it by hand, only to cut a new release, and
 * change RELEASE with it.
 *
 * A package that the live services run is pinned to the version they run. The
 * others are pinned to the newest version that installs with those.
 */
export const PINNED: Readonly<Record<string, string>> = {
  "@wazootech/worlds-sdk": "0.16.14",
  "@wazootech/worlds-sqlite": "0.16.14",
  "@wazootech/worlds-cloudflare": "0.16.14",
  "@wazootech/tools": "0.16.14",
  "@wazootech/sparql-engine": "0.5.19",
  "@wazootech/reasoner": "0.5.0",
  "@wazootech/worlds-kit": "0.1.3",
  "@wazootech/client": "0.7.4",
  "@wazootech/worlds-client": "0.9.0",
  "@wazootech/cli": "0.1.2",
};
