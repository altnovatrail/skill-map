// The page to try the map on by hand. It gives the element
// the graph, the tiers, the manifest and the state the controls choose, and its view, language and
// level of headings by attributes, as app is to; the theme by the element's custom properties, and
// the width by its frame. The skills chosen by Practise are listed as skillchoose tells them, with
// the time. Below it the mosaic of areas of the first slice's modules, in the state, month, goal,
// skills with no tasks and right to change the goal its controls choose, in the same language,
// theme and width; the cell selected is shown as skillselect tells it, and what a skill's window
// asks for as skillchoose and skillgoal tell it. The star changes the page's goal, as app would
// after SetGoal; a full goal's change only is listed. The page keeps nothing once it is closed.

import "../src/element/index.js";
import "../src/element/mosaic.js";
import { MODULE } from "../src/core/fair-shares.fixture.js";
import { goalItem } from "../src/core/mosaic.fixture.js";
import { type NovatrailSkillMap, TAG } from "../src/element/index.js";
import { MOSAIC_TAG, type NovatrailSkillMosaic } from "../src/element/mosaic.js";
import { CHOICES } from "./graphs.js";
import { FIRST_SLICE, type MosaicGoal, type MosaicPreset, mosaicData } from "./mosaic-data.js";
import { PRESETS, type Preset, stateOf } from "./states.js";

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const map = document.querySelector(TAG) as NovatrailSkillMap;
const graph = element<HTMLSelectElement>("graph");
const view = element<HTMLSelectElement>("view");
const lang = element<HTMLSelectElement>("lang");
const state = element<HTMLSelectElement>("state");
const theme = element<HTMLSelectElement>("theme");
const heading = element<HTMLSelectElement>("heading");
const width = element<HTMLSelectElement>("width");
const mosaic = document.querySelector(MOSAIC_TAG) as NovatrailSkillMosaic;
const mosaicState = element<HTMLSelectElement>("mosaic-state");
const month = element<HTMLSelectElement>("mosaic-month");
const goal = element<HTMLSelectElement>("mosaic-goal");
const tutor = element<HTMLSelectElement>("mosaic-tutor");
const goalEdit = element<HTMLSelectElement>("mosaic-goal-edit");

graph.append(...CHOICES.map(({ name }, i) => new Option(name, String(i))));
state.append(...Object.entries(PRESETS).map(([key, title]) => new Option(title, key)));
state.value = "on-the-way";

/**
 * The data the controls choose, by properties: the graph, its tiers and manifest, and the state.
 * The example's own answer is the example's alone, and another graph does not offer it.
 */
function drawData(): void {
  const choice = CHOICES[Number(graph.value)] ?? CHOICES[0];
  if (choice === undefined) return;
  const example = state.querySelector<HTMLOptionElement>('option[value="example"]');
  if (example !== null) example.disabled = choice.name !== MODULE;
  if (example?.disabled && state.value === "example") state.value = "on-the-way";
  element("source").textContent = `${choice.name} — ${choice.source}`;
  map.graph = choice.graph;
  map.tiers = choice.tiers;
  map.manifest = choice.manifest;
  map.skillMap = stateOf(
    state.value as Preset,
    choice.graph,
    choice.tiers,
    choice.manifest,
    new Date(),
  );
}

/** The rest the controls choose: the view, the language and the level of headings by attributes,
 * the theme by the custom properties of the page's class, and the width by the element's frame. */
function drawLook(): void {
  for (const [name, value] of [
    ["lang", lang.value],
    ["heading-level", heading.value],
    ["goal-edit", goalEdit.value],
  ] as const) {
    if (value === "") mosaic.removeAttribute(name);
    else mosaic.setAttribute(name, value);
  }
  for (const [name, value] of [
    ["view", view.value],
    ["lang", lang.value],
    ["heading-level", heading.value],
  ] as const) {
    if (value === "") map.removeAttribute(name);
    else map.setAttribute(name, value);
  }
  document.body.classList.toggle("dark", theme.value === "dark");
  element("frame").classList.toggle("narrow", width.value === "narrow");
  element("mosaic-frame").classList.toggle("narrow", width.value === "narrow");
}

/** The mosaic's data, from the first slice's modules in the state, month and goal chosen. */
function drawMosaic(): void {
  const data = mosaicData(
    CHOICES,
    {
      preset: mosaicState.value as MosaicPreset,
      month: month.value === "yes",
      goal: goal.value as MosaicGoal,
      tutor: tutor.value === "yes",
    },
    new Date(),
  );
  const source = CHOICES.find((choice) => choice.name === FIRST_SLICE[1])?.source ?? "";
  element("mosaic-source").textContent = `${FIRST_SLICE.join(", ")} — ${source}`;
  mosaic.modules = data.modules;
  mosaic.cognitiveMap = data.cognitiveMap;
  mosaic.goal = data.goal;
}

for (const control of [graph, state]) control.addEventListener("change", drawData);
for (const control of [mosaicState, month, goal, tutor]) {
  control.addEventListener("change", drawMosaic);
}
mosaic.addEventListener("skillselect", (event) => {
  element("selected").textContent = `Selected: ${event.detail.skill ?? "none"}`;
});
/** A line of what a skill's window asked for. */
function asked(words: string): void {
  const item = document.createElement("li");
  item.textContent = `${new Date().toLocaleTimeString()} — ${words}`;
  element("asked").prepend(item);
}
mosaic.addEventListener("skillchoose", (event) => asked(`skillchoose ${event.detail.skill}`));
mosaic.addEventListener("skillgoal", (event) => {
  const { skill, action } = event.detail;
  asked(`skillgoal ${action} ${skill}`);
  if (action === "add") mosaic.goal = [...mosaic.goal, goalItem("skill", skill)];
  if (action === "remove") {
    mosaic.goal = mosaic.goal.filter(
      (item) => !(item.item.case === "skill" && item.item.value === skill),
    );
  }
});
for (const control of [view, lang, theme, heading, width, goalEdit]) {
  control.addEventListener("change", drawLook);
}
map.addEventListener("skillchoose", (event) => {
  const item = document.createElement("li");
  item.textContent = `${new Date().toLocaleTimeString()} — ${event.detail.skill}`;
  element("chosen").prepend(item);
});
drawData();
drawMosaic();
drawLook();
