import { expect, test } from "vitest";
import {
  contractsProblems,
  domFreeProblems,
  manifestProblems,
  packProblems,
  withoutComments,
} from "./package.ts";

const build = [
  "package.json",
  "LICENSE",
  "NOTICE",
  "README.md",
  "lib/core/index.js",
  "lib/core/index.d.ts",
  "lib/element/index.js",
  "lib/element/index.d.ts",
  "lib/core/skill-states.js",
  "lib/core/skill-states.d.ts",
  "lib/element/mosaic.js",
  "lib/element/mosaic.d.ts",
  "lib/element/week.js",
  "lib/element/week.d.ts",
  "lib/core/mosaic-counts.js",
  "lib/core/mosaic-counts.d.ts",
];

test("the build, package.json, README.md, LICENSE and NOTICE are what the package takes", () => {
  expect(packProblems(build)).toEqual([]);
});

test("the build may have folders of its own", () => {
  expect(packProblems([...build, "lib/core/map/states.js", "lib/core/map/states.d.ts"])).toEqual(
    [],
  );
});

test("anything else in the package is a problem: sources, tests, checks, a build nested a level deeper", () => {
  expect(
    packProblems([
      ...build,
      "src/core/index.ts",
      "lib/core/index.test.js",
      "lib/core/types.check.d.ts",
      "lib/src/core/index.js",
    ]),
  ).toEqual([
    "npm pack takes src/core/index.ts, which is not part of the build",
    "npm pack takes lib/core/index.test.js, which is not part of the build",
    "npm pack takes lib/core/types.check.d.ts, which is not part of the build",
    "npm pack takes lib/src/core/index.js, which is not part of the build",
  ]);
});

test("a package without its license, its notice or the build of an entry point is a problem", () => {
  expect(packProblems(["package.json", "lib/core/index.js"])).toEqual([
    "npm pack leaves out LICENSE",
    "npm pack leaves out NOTICE",
    "npm pack leaves out lib/element/index.js",
    "npm pack leaves out lib/element/index.d.ts",
    "npm pack leaves out lib/element/mosaic.js",
    "npm pack leaves out lib/element/mosaic.d.ts",
    "npm pack leaves out lib/element/week.js",
    "npm pack leaves out lib/element/week.d.ts",
    "npm pack leaves out lib/core/skill-states.js",
    "npm pack leaves out lib/core/skill-states.d.ts",
    "npm pack leaves out lib/core/mosaic-counts.js",
    "npm pack leaves out lib/core/mosaic-counts.d.ts",
  ]);
});

const element = { types: "./lib/element/index.d.ts", default: "./lib/element/index.js" };
const states = { types: "./lib/core/skill-states.d.ts", default: "./lib/core/skill-states.js" };
const mosaic = { types: "./lib/element/mosaic.d.ts", default: "./lib/element/mosaic.js" };
const week = { types: "./lib/element/week.d.ts", default: "./lib/element/week.js" };
const counts = { types: "./lib/core/mosaic-counts.d.ts", default: "./lib/core/mosaic-counts.js" };
const exports = {
  ".": element,
  "./mosaic": mosaic,
  "./week": week,
  "./states": states,
  "./mosaic-counts": counts,
};
const sideEffects = [
  "./lib/element/index.js",
  "./lib/element/mosaic.js",
  "./lib/element/week.js",
  "./src/element/index.ts",
  "./src/element/mosaic.ts",
  "./src/element/week.ts",
];

test("the three elements, ./states and ./mosaic-counts are the entry points, and the registrations the side effects", () => {
  expect(manifestProblems({ exports, sideEffects })).toEqual([]);
});

test("the DOM-free part as an entry point, or an entry point elsewhere or missing, is a problem", () => {
  expect(
    manifestProblems({
      exports: { ".": { default: "./lib/element/index.js" }, "./core": element },
      sideEffects,
    }),
  ).toEqual([
    "package.json exports ./core, besides the five entry points",
    `package.json's entry point "." is not ${JSON.stringify(element)}`,
    `package.json's entry point "./mosaic" is not ${JSON.stringify(mosaic)}`,
    `package.json's entry point "./week" is not ${JSON.stringify(week)}`,
    `package.json's entry point "./states" is not ${JSON.stringify(states)}`,
    `package.json's entry point "./mosaic-counts" is not ${JSON.stringify(counts)}`,
  ]);
  expect(
    manifestProblems({ exports: { ...exports, "./states": "./lib/core/index.js" }, sideEffects }),
  ).toEqual([`package.json's entry point "./states" is not ${JSON.stringify(states)}`]);
});

test("exports that is no object of entry points is one problem, not one per character", () => {
  expect(manifestProblems({ exports: "./lib/element/index.js", sideEffects })).toEqual([
    "package.json's exports is not an object of entry points",
  ]);
  expect(manifestProblems({ sideEffects })).toEqual([
    "package.json's exports is not an object of entry points",
  ]);
});

test("sideEffects that leaves out the entry, or says there are none, is a problem", () => {
  const problem = `package.json's sideEffects is not ${JSON.stringify(sideEffects)}`;
  expect(manifestProblems({ exports, sideEffects: false })).toEqual([problem]);
  expect(manifestProblems({ exports, sideEffects: ["./lib/element/main.js"] })).toEqual([problem]);
  expect(manifestProblems({ exports, sideEffects: ["./lib/element/index.js"] })).toEqual([problem]);
});

test("JavaScript of the build that imports @altnovatrail/contracts is a problem; a declaration or a comment is not", () => {
  const from =
    'import { AnchorSkillHolding } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";';
  expect(
    contractsProblems([
      {
        path: "lib/core/index.js",
        text: "/** Checked against @altnovatrail/contracts. */\nexport const x = 1;",
      },
      { path: "lib/core/index.d.ts", text: from.replace("import", "import type") },
      { path: "lib/core/a.js", text: from },
      { path: "lib/core/b.js", text: "import '@altnovatrail/contracts';" },
      { path: "lib/core/c.js", text: 'const m = await import("@altnovatrail/contracts/x.js");' },
      { path: "lib/core/d.js", text: 'export { X } from "@altnovatrail/contracts-other";' },
    ]),
  ).toEqual([
    "lib/core/a.js imports @altnovatrail/contracts, whose code app alone ships",
    "lib/core/b.js imports @altnovatrail/contracts, whose code app alone ships",
    "lib/core/c.js imports @altnovatrail/contracts, whose code app alone ships",
  ]);
});

test("./states that imports, at any depth, only the DOM-free part is no problem", () => {
  const files = new Map([
    ["lib/core/skill-states.js", 'import { mapStates } from "./states.js";\nexport {};'],
    ["lib/core/states.js", 'export * from "./map/rule.js";\nexport * from "./states.js";'],
    ["lib/core/map/rule.js", 'import "../states.js";'],
    ["lib/element/index.js", 'import "../core/index.js";'],
  ]);
  expect(domFreeProblems(files)).toEqual([]);
});

test("./states that reaches the element, another package or a file not built is a problem", () => {
  const files = new Map([
    ["lib/core/skill-states.js", 'import { mapStates } from "./states.js";\nimport("./late.js");'],
    ["lib/core/states.js", 'import { TAG } from "../element/index.js";\nimport "yaml";'],
  ]);
  expect(domFreeProblems(files)).toEqual([
    "lib/core/states.js imports lib/element/index.js, outside the DOM-free part lib/core/",
    "lib/core/states.js imports yaml, and ./states takes no other package",
    "./states imports lib/core/late.js, which is not built",
  ]);
});

test("./states: what a comment names does not count, and a module by a computed name is a problem", () => {
  const files = new Map([
    [
      "lib/core/skill-states.js",
      '/** The words come from "../element/words.js". */\n// taken from "@altnovatrail/spec"\nimport "./states.js";',
    ],
    ["lib/core/states.js", 'const name = "../element/index.js";\nawait import(name);'],
  ]);
  expect(domFreeProblems(files)).toEqual([
    "lib/core/states.js imports a module by a computed name",
  ]);
});

test("./states: import( with a literal after space is no computed name", () => {
  const files = new Map([
    ["lib/core/skill-states.js", 'await import( "./states.js");'],
    ["lib/core/states.js", ""],
  ]);
  expect(domFreeProblems(files)).toEqual([]);
});

test("comments go, blocks and whole lines, an unclosed block to the end; code stays", () => {
  expect(withoutComments('a /* x\n y */ b\n  // c "d"\ne // f')).toBe("a  b\ne // f");
  expect(withoutComments("a /* never closed\nimport 'x';")).toBe("a ");
});

test("./mosaic-counts may import the closed list of areas of @altnovatrail/spec, and nothing else of a package", () => {
  const files = new Map([
    ["lib/core/mosaic-counts.js", 'import { mosaic } from "./mosaic.js";'],
    [
      "lib/core/mosaic.js",
      'import AREAS from "@altnovatrail/spec/format/areas.json" with { type: "json" };\nimport "./states.js";',
    ],
    ["lib/core/states.js", 'import "@altnovatrail/spec/format/icons.json";'],
  ]);
  expect(domFreeProblems(files, "mosaic-counts")).toEqual([
    "lib/core/states.js imports @altnovatrail/spec/format/icons.json, and ./mosaic-counts takes no other package",
  ]);
});
