import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { FORMAT_FILE, RELEASE } from "../demo/release.ts";
import {
  indexEntries,
  LEFT,
  MODULES,
  openPackage,
  render,
  SPEC,
  sha256Of,
  TARGET,
  URLS,
  vectorOf,
} from "./demo-data.ts";

const bytes = (text: string) => new TextEncoder().encode(text);
/** The format the demo reads, and one it does not. */
const FORMAT = SPEC.format;
const OTHER = "99.0";

const INDEX = bytes(
  JSON.stringify({
    module_format_version: FORMAT,
    modules: {
      "z/last": {
        "0.1.0": { module_format_version: FORMAT, package_digest: "sha256:z", release: "v0.1.0" },
      },
      "a/first": {
        "0.9.0": { module_format_version: FORMAT, package_digest: "sha256:old", release: "v0.1.0" },
        "0.10.0": {
          module_format_version: FORMAT,
          package_digest: "sha256:new",
          release: "v0.2.0",
        },
        "0.11.0": { module_format_version: FORMAT, package_digest: "sha256:no-release" },
        "1.0.0": {
          module_format_version: FORMAT,
          package_digest: "sha256:gone",
          withdrawn: { reason: "x" },
        },
        "2.0.0": { module_format_version: OTHER, package_digest: "sha256:later" },
      },
      "novatrail/english-essays": {
        "0.4.0": { module_format_version: FORMAT, package_digest: "sha256:l", release: "v0.1.0" },
      },
      "b/none": { "1.0.0": { module_format_version: OTHER, package_digest: "sha256:b" } },
    },
  }),
);

test("the index is the pinned one, and gives each module its latest version that is readable, not withdrawn and held by a release, but for the modules that left", () => {
  expect(indexEntries(INDEX, sha256Of(INDEX))).toEqual([
    { id: "a/first", version: "0.10.0", digest: "sha256:new", release: "v0.2.0" },
    { id: "z/last", version: "0.1.0", digest: "sha256:z", release: "v0.1.0" },
  ]);
  expect(LEFT).toContain("novatrail/english-essays");
  expect(() => indexEntries(INDEX, "0".repeat(64))).toThrow(
    `module-index.json is sha256 ${sha256Of(INDEX)}, not ${"0".repeat(64)}`,
  );
});

const SERVER = bytes(
  JSON.stringify({
    manifest: { id: "a/first" },
    skill_graph: { tiers: ["One"], skills: { s: { title: "S" } }, retired_skills: { r: {} } },
    skill_tiers: { s: 1 },
    skill_areas: { s: "logic" },
    tasks: {},
  }),
);
const INVENTORY = bytes(
  JSON.stringify({ server_part: { digest: `sha256:${sha256Of(SERVER)}`, size: SERVER.length } }),
);
const DIGEST = `sha256:${sha256Of(INVENTORY)}`;

test("a package gives its manifest, the open view of its graph and its tiers along the chain of digests", () => {
  expect(openPackage(INVENTORY, SERVER, DIGEST)).toEqual({
    manifest: { id: "a/first" },
    graph: { tiers: ["One"], skills: { s: { title: "S" } } },
    tiers: { s: 1 },
    areas: { s: "logic" },
  });
});

test("a link of the chain that does not hold refuses the package: an inventory or a server part changed", () => {
  const changed = (from: Uint8Array) => {
    const copy = from.slice();
    copy[copy.length - 2] = (copy[copy.length - 2] ?? 0) ^ 1;
    return copy;
  };
  expect(() => openPackage(changed(INVENTORY), SERVER, DIGEST)).toThrow(
    `inventory.json is not the package ${DIGEST} the index names`,
  );
  expect(() => openPackage(INVENTORY, changed(SERVER), DIGEST)).toThrow(
    `server.json of ${DIGEST} is not the server part its inventory names`,
  );
});

test("a vector of tiers gives its graph and its tiers, and one without them is refused", () => {
  const vector = vectorOf(
    "chain",
    "# a note\nskill_graph:\n  skills:\n    a: { title: A, assessability: verdict }\nskill_tiers:\n  a: 1\n",
  );
  expect(vector).toEqual({
    name: "chain",
    source: `spec ${SPEC.tag}, format/vectors/tiers/chain.yaml`,
    graph: { skills: { a: { title: "A", assessability: "verdict" } } },
    tiers: { a: 1 },
    areas: {},
    manifest: null,
  });
  expect(() => vectorOf("empty", "skill_graph: {}\n")).toThrow(
    "has no skill_graph and skill_tiers",
  );
});

test("the pinned digests in the demo are what render writes for them, and name the releases the script reads", () => {
  expect(RELEASE.sha256).toMatch(/^[0-9a-f]{64}$/);
  expect(FORMAT_FILE.sha256).toMatch(/^[0-9a-f]{64}$/);
  expect(readFileSync(TARGET, "utf8")).toBe(render(RELEASE.sha256, FORMAT_FILE.sha256));
  expect(RELEASE.release).toBe(`${MODULES.repository} ${MODULES.tag}`);
  expect(FORMAT_FILE).toMatchObject({
    release: `${SPEC.repository} ${SPEC.tag}`,
    file: `format-${SPEC.format}.tar.gz`,
  });
  expect(URLS).toEqual([
    "https://github.com/altnovatrail/modules/releases/download/v0.2.23/module-index.json",
    "https://github.com/altnovatrail/modules/releases/download/v0.2.23/module-index.json.sigstore.json",
    "https://github.com/altnovatrail/spec/releases/download/v0.31.0/format-0.7.tar.gz",
    "https://github.com/altnovatrail/spec/releases/download/v0.31.0/format-0.7.tar.gz.sigstore.json",
  ]);
});
