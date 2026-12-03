// After just build: the package the way a consumer takes it.
//
//   node scripts/package.ts
//
// The five entry points and their declarations are where package.json says — the three elements,
// the map's, the mosaic's and the week's, the rule of the states, ./states, and the counts of the
// mosaic and of a week, ./mosaic-counts —, its sideEffects keep the elements' registrations, and
// the package's name resolves to each; ./states and ./mosaic-counts import nothing outside the
// DOM-free part but the closed list of areas of @altnovatrail/spec, and Node, which has no DOM,
// imports them; npm pack takes the build and nothing of the sources, the tests or the tools; and no
// JavaScript of the build imports @altnovatrail/contracts, whose types alone the package takes, so
// that app keeps one copy of the contracts' code, its own. Run from the repository's root, inside
// the package, where Node resolves the package's own name.

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

/** The element's entry point, which registers it when imported. */
const ELEMENT = { types: "./lib/element/index.d.ts", default: "./lib/element/index.js" };
/** The mosaic's entry point, which registers it when imported. */
const MOSAIC = { types: "./lib/element/mosaic.d.ts", default: "./lib/element/mosaic.js" };
/** The map of a week's entry point, which registers it when imported. */
const WEEK = { types: "./lib/element/week.d.ts", default: "./lib/element/week.js" };
/** The rule of the states, one function for app's module card, which registers nothing. */
const STATES = { types: "./lib/core/skill-states.d.ts", default: "./lib/core/skill-states.js" };
/**
 * The counts of the mosaic and of a week, for app's title line, goal bar and week bar: nothing
 * registered.
 */
const COUNTS = { types: "./lib/core/mosaic-counts.d.ts", default: "./lib/core/mosaic-counts.js" };
/** The entry points, by their subpaths in exports. */
const ENTRIES: Readonly<Record<string, typeof ELEMENT>> = {
  ".": ELEMENT,
  "./mosaic": MOSAIC,
  "./week": WEEK,
  "./states": STATES,
  "./mosaic-counts": COUNTS,
};
/** The entry points without the DOM, by subpath, each with the functions it gives. */
const DOM_FREE: Readonly<Record<string, readonly string[]>> = {
  states: ["skillStates"],
  "mosaic-counts": ["mosaicCounts", "weekCounts"],
};
/** What sideEffects names: the elements' registrations, in the build and in the sources. */
const SIDE_EFFECTS = [
  ELEMENT.default,
  MOSAIC.default,
  WEEK.default,
  "./src/element/index.ts",
  "./src/element/mosaic.ts",
  "./src/element/week.ts",
];
/** The one module of another package a DOM-free entry point may import: the closed list of areas. */
const AREAS_FILE = "@altnovatrail/spec/format/areas.json";
/**
 * The paths npm pack takes, besides the build: package.json, the files npm always adds, and NOTICE,
 * which names the icons the package embeds.
 */
const ALWAYS = new Set(["package.json", "README.md", "LICENSE", "NOTICE"]);
/** A file of the build: JavaScript or a declaration, at any depth under lib/core or lib/element. */
const BUILT = /^lib\/(core|element)\/(?:[^/]+\/)*[^/]+\.(js|d\.ts)$/;
/** What the build leaves out (tsconfig.build.json): tests, their fixtures and type-only checks. */
const NOT_SHIPPED = /\.(test|fixture|check)\.(js|d\.ts)$/;
/**
 * A module specifier of @altnovatrail/contracts in JavaScript: `from "…"`, `import "…"` or
 * `import("…")`. A comment that names the package imports nothing, and does not count. The space
 * after the keyword goes to one quantifier, and the space after `(` to another that only follows
 * `(`, so that no input has two ways to match it.
 */
const CONTRACTS = /\b(?:from|import)\s*(?:\(\s*)?["']@altnovatrail\/contracts["'/]/;

/** Every problem with the files npm pack takes. */
export function packProblems(paths: readonly string[]): string[] {
  const problems: string[] = [];
  for (const path of paths) {
    if (ALWAYS.has(path)) continue;
    if (!BUILT.test(path) || NOT_SHIPPED.test(path)) {
      problems.push(`npm pack takes ${path}, which is not part of the build`);
    }
  }
  const entries = Object.values(ENTRIES).flatMap((entry) => [entry.default, entry.types]);
  for (const path of ["package.json", "LICENSE", "NOTICE", ...entries.map((e) => e.slice(2))]) {
    if (!paths.includes(path)) problems.push(`npm pack leaves out ${path}`);
  }
  return problems;
}

/**
 * Every problem with what package.json says of the entry points: there are five, each where
 * ENTRIES says, and sideEffects names the three elements' JavaScript, or a consumer's bundler would
 * drop their registration, and the sources' entries beside them, which the demo builds from: npm
 * pack takes nothing of src/, so for a consumer they name no file. ./states and ./mosaic-counts
 * have no side effect, and sideEffects does not name them.
 */
export function manifestProblems(manifest: { exports?: unknown; sideEffects?: unknown }): string[] {
  const { exports, sideEffects } = manifest;
  const problems: string[] = [];
  if (typeof exports !== "object" || exports === null || Array.isArray(exports)) {
    problems.push(`package.json's exports is not an object of entry points`);
  } else {
    for (const entry of Object.keys(exports)) {
      if (!Object.hasOwn(ENTRIES, entry)) {
        problems.push(`package.json exports ${entry}, besides the five entry points`);
      }
    }
    for (const [entry, paths] of Object.entries(ENTRIES)) {
      const given = (exports as Record<string, unknown>)[entry];
      if (JSON.stringify(given) !== JSON.stringify(paths)) {
        problems.push(`package.json's entry point "${entry}" is not ${JSON.stringify(paths)}`);
      }
    }
  }
  if (JSON.stringify(sideEffects) !== JSON.stringify(SIDE_EFFECTS)) {
    problems.push(`package.json's sideEffects is not ${JSON.stringify(SIDE_EFFECTS)}`);
  }
  return problems;
}

/** Every file of the build's JavaScript that imports @altnovatrail/contracts, which only types may. */
export function contractsProblems(files: readonly { path: string; text: string }[]): string[] {
  return files
    .filter(({ path, text }) => path.endsWith(".js") && CONTRACTS.test(text))
    .map(({ path }) => `${path} imports @altnovatrail/contracts, whose code app alone ships`);
}

/**
 * A module specifier of JavaScript: `from "…"`, `import "…"` or `import("…")`, the specifier in
 * its group. The same shape as CONTRACTS, for any specifier.
 */
const SPECIFIER = /\b(?:from|import)\s*(?:\(\s*)?["']([^"']+)["']/g;
/** An `import(…)` whose module is no string literal, which no check can follow. */
const COMPUTED = /\bimport\s*\((?!\s*["'])/;

/**
 * JavaScript without its comments, which tsc keeps in the build: each block `/* … *\/`, and each
 * line that holds nothing but space before `//`. What a comment names imports nothing. It reads
 * by indexOf, not by a regular expression, so that its time stays linear in the text.
 */
export function withoutComments(text: string): string {
  let code = "";
  let at = 0;
  for (let open = text.indexOf("/*"); open !== -1; open = text.indexOf("/*", at)) {
    code += text.slice(at, open);
    const close = text.indexOf("*/", open + 2);
    at = close === -1 ? text.length : close + 2;
  }
  code += text.slice(at);
  return code
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("//"))
    .join("\n");
}

/**
 * Every problem with what a DOM-free entry point, ./states or ./mosaic-counts, imports, at any
 * depth, of the build's JavaScript given by path: only modules of the DOM-free part, lib/core/, so
 * that it pulls in neither an element's registration nor the DOM, nothing of another package but
 * the closed list of areas, and no module by a name worked out at run time. What a comment names
 * does not count.
 */
export function domFreeProblems(files: ReadonlyMap<string, string>, entry = "states"): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  const start = ENTRIES[`./${entry}`]?.default.slice(2);
  const queue = start === undefined ? [] : [start];
  for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
    if (seen.has(path)) continue;
    seen.add(path);
    const text = files.get(path);
    if (text === undefined) {
      problems.push(`./${entry} imports ${path}, which is not built`);
      continue;
    }
    const code = withoutComments(text);
    if (COMPUTED.test(code)) problems.push(`${path} imports a module by a computed name`);
    for (const [, specifier = ""] of code.matchAll(SPECIFIER)) {
      if (specifier === AREAS_FILE) continue;
      if (!specifier.startsWith(".")) {
        problems.push(`${path} imports ${specifier}, and ./${entry} takes no other package`);
        continue;
      }
      const target = posix.normalize(posix.join(posix.dirname(path), specifier));
      if (target.startsWith("lib/core/")) queue.push(target);
      else problems.push(`${path} imports ${target}, outside the DOM-free part lib/core/`);
    }
  }
  return problems;
}

/** The files under a folder, at any depth, with paths relative to the repository's root. */
function filesUnder(folder: string): string[] {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

async function main(): Promise<string[]> {
  const manifest = JSON.parse(readFileSync("package.json", "utf8")) as {
    name: string;
    exports?: unknown;
    sideEffects?: unknown;
  };
  const problems = manifestProblems(manifest);
  for (const entry of Object.values(ENTRIES)) {
    for (const file of [entry.types, entry.default]) {
      if (!existsSync(file)) problems.push(`${file} is not built`);
    }
  }
  if (problems.length > 0) return problems;

  for (const [entry, paths] of Object.entries(ENTRIES)) {
    const specifier = posix.join(manifest.name, entry);
    try {
      const resolved = fileURLToPath(import.meta.resolve(specifier));
      if (!resolved.endsWith(paths.default.slice(1))) {
        problems.push(`${specifier} resolves to ${resolved}, not to ${paths.default}`);
      }
    } catch (error) {
      problems.push(`${specifier} does not resolve: ${(error as Error).message}`);
    }
  }
  const built = new Map(filesUnder("lib").map((path) => [path, readFileSync(path, "utf8")]));
  problems.push(...contractsProblems([...built].map(([path, text]) => ({ path, text }))));
  for (const [entry, names] of Object.entries(DOM_FREE)) {
    problems.push(...domFreeProblems(built, entry));
    // Node has no DOM: what reaches an element or the DOM fails here, on HTMLElement.
    const specifier = posix.join(manifest.name, entry);
    try {
      const module = await import(specifier);
      for (const name of names) {
        if (typeof module[name] !== "function") {
          problems.push(`${specifier} gives no function ${name}`);
        }
      }
    } catch (error) {
      problems.push(`${specifier} fails to import in Node: ${(error as Error).message}`);
    }
  }
  // The npm that comes with this very Node, by its path in Node's distribution and run by this
  // Node: no program is looked up in PATH.
  const npm = join(
    dirname(process.execPath),
    "..",
    "lib",
    "node_modules",
    "npm",
    "bin",
    "npm-cli.js",
  );
  if (!existsSync(npm)) return [...problems, `npm is not at ${npm}, beside this Node`];
  const packed = JSON.parse(
    execFileSync(process.execPath, [npm, "pack", "--dry-run", "--json", "--ignore-scripts"], {
      encoding: "utf8",
    }),
  ) as { files: { path: string }[] }[];
  problems.push(...packProblems(packed[0]?.files.map((file) => file.path) ?? []));
  return problems;
}

if (import.meta.main) {
  const problems = await main();
  for (const problem of problems) console.log(`package: ${problem}`);
  console.log(problems.length === 0 ? "package: ok" : `package: ${problems.length} problems`);
  process.exitCode = problems.length === 0 ? 0 : 1;
}
