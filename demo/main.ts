// The page to try the map on by hand. It gives the element
// the graph, the tiers, the manifest and the state the controls choose, and its view, language and
// level of headings by attributes, as app is to; the theme by the element's custom properties, and
// the width by its frame. The skills chosen by Practise are listed as skillchoose tells them, with
// the time. Below it the mosaic of areas of the first slice's modules, in the state, month, goal,
// skills with no tasks and right to change the goal its controls choose, in the same language,
// theme and width; the cell selected is shown as skillselect tells it, and what a skill's window
// asks for as skillchoose and skillgoal tell it. The star changes the page's goal, as app would
// after SetGoal; a full goal's change only is listed. Last the map of a week of the same modules in
// the mosaic's state, the week before it chosen, with the row pressed as areaselect tells it and
// what the week gave as the week's counts give it. The page keeps nothing once it is closed.

import "../src/element/index.js";
import "../src/element/mosaic.js";
import { MODULE } from "../src/core/fair-shares.fixture.js";
import { goalItem } from "../src/core/mosaic.fixture.js";
import { type NovatrailSkillMap, TAG } from "../src/element/index.js";
import { MOSAIC_TAG, type NovatrailSkillMosaic } from "../src/element/mosaic.js";
import "../src/element/week.js";
import { weekCounts } from "../src/core/mosaic-counts.js";
import { type NovatrailSkillWeek, WEEK_TAG } from "../src/element/week.js";
import { CHOICES } from "./graphs.js";
import { FIRST_SLICE, type MosaicGoal, type MosaicPreset, mosaicData } from "./mosaic-data.js";
import { PRESETS, type Preset, stateOf } from "./states.js";
import { type WeekChoice, weekData } from "./week-data.js";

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
const week = document.querySelector(WEEK_TAG) as NovatrailSkillWeek;
const weekChoice = element<HTMLSelectElement>("week-choice");
const weekArea = element<HTMLSelectElement>("week-area");
/** The area whose row is pressed: the control's choice, or the learner's last press. */
let pressed: string | null = weekArea.value === "" ? null : weekArea.value;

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
  if (lang.value === "") week.removeAttribute("lang");
  else week.setAttribute("lang", lang.value);
  document.body.classList.toggle("dark", theme.value === "dark");
  element("frame").classList.toggle("narrow", width.value === "narrow");
  element("mosaic-frame").classList.toggle("narrow", width.value === "narrow");
  element("week-frame").classList.toggle("narrow", width.value === "narrow");
}

/**
 * The map of a week: the mosaic's state as this week, against the week before as chosen, and what
 * the week gave, as app's week bar would say it from the same counts.
 */
function drawWeek(): void {
  const now = new Date();
  const data = weekData(
    CHOICES,
    mosaicState.value as MosaicPreset,
    weekChoice.value as WeekChoice,
    now,
  );
  week.modules = data.modules;
  week.week = data.week;
  week.previousWeek = data.previousWeek;
  week.goal = data.goal;
  week.area = pressed;
  element("week-pressed").textContent = `Pressed: ${pressed ?? "none"}`;
  const { gained } = weekCounts(data.modules, data.week, data.previousWeek, data.goal, now);
  element("week-gained").textContent =
    gained === null
      ? "The first week: nothing to tell what it gave by."
      : gained.length === 0
        ? "Nothing new this week."
        : `+${gained.length} this week: ${gained.join(", ")}`;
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
for (const control of [mosaicState, weekChoice]) {
  control.addEventListener("change", drawWeek);
}
weekArea.addEventListener("change", () => {
  pressed = weekArea.value === "" ? null : weekArea.value;
  drawWeek();
});
// A press of an area the control does not name adds it there, so the two keep one choice.
week.addEventListener("areaselect", (event) => {
  pressed = event.detail.area;
  if (![...weekArea.options].some((option) => option.value === pressed)) {
    weekArea.append(new Option(pressed, pressed));
  }
  weekArea.value = pressed;
  element("week-pressed").textContent = `Pressed: ${pressed}`;
});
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
drawWeek();
drawLook();
