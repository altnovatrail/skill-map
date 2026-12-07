# skill-map — architecture

> What the component does, what it does not do and what is still to be decided about it. This is the detail of its card, the one in `spec/docs/architecture.md` whose heading names `skill-map`. The card stays the summary: if the detail changes what the card says, the card is changed in `spec` the same way as a question for its registers, by a row «В реестр spec».
>
> Why it was decided so and not otherwise is in [decisions.md](decisions.md); the work plan is in [RUN.md](../RUN.md). The concepts are the glossary of `spec/docs/concepts.md`. The documents and decisions of `spec` are under `spec/docs/`; a text here says in words what it takes from them, and cites none.

## 1. Purpose and boundaries

**Does:**
- draws a module's skill graph: the skills by tiers and the links between them — the prerequisites. `module-kit` computes the tier from the graph when it builds the package, and the author gives the tiers their names;
- shows on the graph the state of the learner model — the mastery of each skill: what is mastered, what opens up and what it rests on. A learner has one learner model, and the skill map is its visible part;
- in the first slice, shows the maps of three modules of two subjects — a map per module: which one to show, `app` chooses. The level in the learner model is per module, not per subject and not for the whole model, and the links between modules carry only prerequisites, through anchor skills, not the level;
- lets the learner choose a skill on the map — this is the entry "Skill map" in the app. By the chosen skill the engine chooses the next task, in the mode "the learner chose the skill on the skill map";
- draws the mosaic of areas of the cognitive map: every skill of every module of the profile, each a cell in its area, and gives the same counts to the title line that its consumer draws beside it; a cell opens its skill's window — its state, the skills of the other modules that teach the same anchor skill, its path, what it builds on and opens —, whose action "Practise" is an event that the consumer carries out. It draws no goal for the tutor and offers none: the goal is one area for a month, which `app` sets from its own window of an ability, and the tab Skills of `app`'s cognitive map is a profile of abilities that `app` draws itself, not the mosaic;
- draws the map of a week of the cognitive map's history, on the tab Progress of its screen: a row per area, a star for the area of the goal, its count that week and its cells in their state of that week, those mastered in it ringed; a row pressed is an event, by which `app` chooses the area its chart shows, and the same counts go to `app` for its week bar;
- meets the standard of the UI packages: accessibility — WCAG 2.2 at level AA, and beyond it targets no smaller than 44 × 44 CSS px and motion by `prefers-reduced-motion`; for the map — a text alternative of the graph, `lang` on a skill's title, mastery not by color alone, the keyboard and moving the map without dragging. Translations follow the shared rules of the packages, into each interface language, `en` and `ru`; icons are from the set Material Symbols, embedded at build time.

**Does not:**
- does not fetch data: everything it draws comes to it ready from `api` through its consumer, `app`;
- does not compute mastery and does not change the learner model. Mastery by evidence is estimated by `learner-model`, a library inside `api`, and the display — the skill map, ratings, ranks — is derived from the model and does not affect it back;
- does not compute the tiers: they come to it ready;
- does not choose the next lesson or task: the engine does that;
- shows no ranks in the first slice: what a rank is in NovaTrail is decided by О-13;
- is not loaded at run time: `app` builds it in at build time, at an exact version. At run time only the modules' widgets are loaded, in an iframe sandbox.

**Data and links:**
- draws what it was given. The graph and the tiers `app` takes from `api` by the package digest of the module's current version, `GetSkillGraph`, and the state of the skills by `GetSkillMap`; for the mosaic, the state of the skills of every module at once by `GetCognitiveMap`, and the area of each skill, `skill_areas`, with the graph; for the map of a week, the state at the end of each of the last twelve weeks by `GetMapHistory`; this is the contract `app` ↔ `api`, the package `novatrail.api.v1` on protobuf and buf, described in the [contracts text](../spec/contracts/README.md);
- the state of the skills is a learner's data. The learner model lives in the database of `api`: the evidence log is append-only, and the state of the skills is a cache. What goes to the device for the map is the state of the skills of the module's current version, without traps. The package itself keeps none of it on the device: the state of the skills lives in the element's memory while it is on the page. In the repository there are no learners' data and no secrets, and the examples are synthetic;
- the consumers:
  - stage 2 — `app`: the learner's screen and the section for adults;
  - later — `site`, stage 3, and the author's tools.

  A second consumer — a site, for example — gets a second build of the same package. A UI package enters its consumer as a web component: it gets data through properties, gives the work through a method, and gives changes and requests through events; it names its elements itself, and the data types that the repositories share it takes from the releases of `spec`. For the map this is the element `<novatrail-skill-map>`, for the mosaic of areas `<novatrail-skill-mosaic>`, and for the map of a week `<novatrail-skill-week>`: the data through properties, the choice of a skill and the area pressed through events, and none has methods. Beside them the package gives the rule of the states as one function, `./states`, for the module card of `app`, and the counts of the mosaic and of a week, `./mosaic-counts`, for the title line and the week bar of the cognitive map;
- at build time it depends on nothing but `spec`; at build time `app` depends on it, and from stage 3 `site` does too. The package comes out in npm, in the scope `@altnovatrail`, as a file of a signed GitHub release; how it is built, checked and accepted is in the design below;
- the license is Apache-2.0; dependencies only with licenses compatible with it;
- stage 2, "The first slice with a learner", together with `tutor`, `canvas`, `api`, `app` and `infra`. The code of `skill-map` comes after the stage's first code — `tutor` and `canvas` —, together with `api`, `app` and `infra`.

## 2. To decide when detailed

For the module map the card leaves nothing to decide: the detailing decided the data and the element's agreement, the layout and the tiers on the map and the ranks on the map, and `spec` decided the tiers and publishing. For the cognitive map the card left the elements of the mosaic and of the weekly view, which skills make one cell and its state, and the skill's window across the modules: the mosaic, its cell, the window and the map of a week are decided below. The design below holds all of it. The points below say each decision in a sentence; the fifth is open.

**Deferred on purpose:**
- what a rank is in NovaTrail — О-13, which holds the conclusions of the map's detailing too. Until it is decided, there are no ranks on the map;
- folding the distant tiers — Д3 in [run/DEBT.md](../run/DEBT.md): come back to it when a module has more than six tiers;
- the adult's view of the mosaic, without "Practise", as the module map's attribute `view` has it: come back to it with the first consumer that shows the mosaic to an adult; `app`'s cognitive map shows its own profile of abilities in the mosaic's place.

### 2.1. The layout of the graph — decided

- **The gist:** the package lays out the map itself, on the device: a column for each tier from left to right, each tile level with what it builds on and every link drawn, where the map's width holds them; otherwise a band for each tier from top to bottom, with wrapping. The anchor skills stand first, in a row. A chosen skill lights its whole chain, and its card stands at the bottom of the window.

### 2.2. Tiers — decided in `spec`

- **The gist:** the tier is computed from the graph, and the author gives the tiers their names; the map draws a column or a band for each tier and computes none.

### 2.3. Ranks (О-13) — decided for the map

- **The gist:** in the first slice there are no ranks on the map, and what a rank is in NovaTrail is О-13.

### 2.4. Where the package is published — decided in `spec`

- **The gist:** the package comes out in npm, in the scope `@altnovatrail`, and the signature of the release file is checked by the recipe `release-verify` of `spec`.

### 2.5. Modules that teach an anchor skill whose holding is "unknown" — open (Д211 spec)

- **The gist:** an anchor skill in the response of `GetSkillMap` has `teaching_modules` — the IDs of the modules of the module catalog of `api` that teach the anchor skill and are not connected to the profile: their current version suits the profile by audience and names the skill in `teaches`. The answer of `spec` to the row В36 of `engine` says to show them to the adult and the learner at "unknown" — with the title from the open view of the module manifest and connecting, `ConnectModule`, — and where, on the map or beside it, the detailings of `app` and `skill-map` decide (Д211 spec). The map does not read the field.
- **What is known:** the map draws what `app` gave it, and itself does nothing but the events `skillchoose` and `skillopen`. It has no titles of the skills of other modules, so it does not show `teaching_skills`; the titles of the catalog's modules are not in its data either — the open views of their module manifests are held by `app`. Connecting a module is a request of `app` to `api`. `app` decides its own "where" along with its work on the skill map (Д211 spec).
- **Options:**
  - (a) not on the map: `app` shows the modules beside it, and the map, as now, says "unknown" with the reason. The element's agreement does not change;
  - (b) on the map, in the details of an anchor skill at "unknown": the modules by title and a button to connect. This needs a new property with the modules' titles — `app` takes them from the module manifests — and a new event with the module's ID, that is, a change of the data and of the element's agreement in the decision log and an edit of the card in `spec` by a row «В реестр spec».
- **Recommendation:** (a), until `app` has decided its screen: connecting is an action on the profile, not on the map, and the element's agreement stays what `app` already builds in. If `app` decides to show the modules in the card of an anchor skill, then (b), as a task of its own.
- **Decides:** the author — the row В11 of table 3, [run/QUESTIONS.md](../run/QUESTIONS.md).

### 2.6. The mosaic of areas — decided

- **The gist:** a second element, `<novatrail-skill-mosaic>` at the entry point `./mosaic`, draws every skill of the modules of `GetCognitiveMap` as a cell in its area, a cell being a skill of its own module; it draws the month's gain itself, and `./mosaic-counts` gives the consumer the same counts. A cell opens its skill's window inside the element, a modal pop-over that is a sheet from the bottom below 600 CSS px; its practice is the event `skillchoose`, which the consumer carries out. It knows no goal for the tutor.

### 2.7. The map of a week — decided

- **The gist:** a third element, `<novatrail-skill-week>` at the entry point `./week`, draws a week of `GetMapHistory` as a row per area, by the mosaic's cells and rule of the states, and rings the cells mastered in the week against the week before it in the same answer; the area of the goal for the tutor has a star in place of its initial; a row pressed is the event `areaselect`, and `weekCounts` of `./mosaic-counts` gives `app` the same counts and the cells the week gave.

## 3. How it is built

Which parts the component consists of, its types and data, and how it is linked with other repositories: the data and the element's agreement, the layout, the ranks on the map, what `spec` decided about the tiers and publishing, the mosaic of areas and the map of a week.

### 3.1. The data for the display

Everything the map draws comes to it ready from `app`: the open view of the graph and the tiers — the response of `GetSkillGraph`, the module manifest — the response of `GetManifest` by the same digest, the state — the response of `GetSkillMap`. The map needs no fields beyond the contract. It itself stores nothing: the state lives in the element's memory while it is on the page.

The titles, the descriptions, the names of the tiers and of the bands are in the module's explanation language, with its `lang`; the titles of anchor skills are English, with `lang="en"`. "Learner" and "adult" are the element's views, by its attribute `view`; without the state there are neither the marks of state nor the adult's details.

| What is on the map | Field | Concept of `spec` | Learner | Adult |
|---|---|---|---|---|
| a skill, by its local ID | the key of `skills` of the graph's open view | skill | yes | yes |
| the skill's title | `skills.<id>.title` | skill | yes | yes |
| the description | `skills.<id>.description` | skill | yes | yes |
| the links and what a locked skill waits for | `skills.<id>.prerequisites` | prerequisite | yes | yes |
| the mark "feedback by criteria" or "not assessed" | `skills.<id>.assessability` | assessability | yes | yes |
| what the skill teaches | `skills.<id>.teaches` | anchor skill | yes | yes |
| the skill's tier | `skill_tiers` of the response of `GetSkillGraph` | tier | yes | yes |
| the tier's name or its number | `tiers` of the graph's open view | tier | yes | yes |
| the language of the titles | `languages.explanation` of the module manifest | explanation language | — | — |
| the skill's full ID in the event | `id` of the module manifest | full ID | — | — |
| the state on the map, below | `SkillState`: `evidence_count`, `mastery_band`, `review_date`, `review_due`, `tasks_passed`, `no_tasks` | the state of a skill | yes | yes |
| the number of pieces of evidence | `SkillState.evidence_count` | evidence | no | yes |
| the last practice | `SkillState.last_practiced_at` | the state of a skill | no | yes |
| the mastery band | `SkillState.mastery_band` and `bands` of the module manifest, its `title` | mastery band | no | yes |
| the review date | `SkillState.review_date`, `review_due` | forgetting and repetition | no | yes |
| the estimate, the uncertainty, the retention, the cautious probability | `SkillState.estimate`, `uncertainty`, `retention`, `cautious_probability` | learner model | no | no |
| an anchor skill before tier 1 and in a skill's card | `AnchorSkillState.anchor_skill`; the title — from the dictionary the package embeds | anchor skill | yes | yes |
| "held", "not held", "unknown" | `AnchorSkillState.holding` | anchor skill | yes | yes |
| why not held or unknown | `AnchorSkillState.reason` | anchor skill | yes | yes |
| the skills that teach the anchor skill | `AnchorSkillState.teaching_skills` | anchor skill | no | no |
| the modules of the catalog that teach the anchor skill and are not connected | `AnchorSkillState.teaching_modules` | anchor skill | no | no |
| the package digest | `GetSkillMapResponse.package_digest` | module package | — | — |
| the band of the module's level | `GetSkillMapResponse.level_band` | mastery band | no | no |
| when an adult last set the module's level | `GetSkillMapResponse.level_set_at` | the adult's correction of a module's level | no | no |

"—" — the field is not shown but serves the map. The map does not name the skills that teach an anchor skill: they are the full IDs of skills of other modules, and it has no titles for them; the skills of its own module that teach it are seen by `teaches`. The modules that teach an anchor skill and are not connected are IDs of the catalog's modules: the map does not show them, and whether it will is the open point above. There are no traps on the map. The band of the module's level and when an adult last set it are in the answer: `app` shows them — the adult's "Easier" and "Harder", and to every learner "the level was set by an adult" with its date —, and the element reads neither.

### 3.2. The states on the map

A skill with the assessability `verdict` has one of six states, the first that fits, in order:

| State | When | Choice on the learner's view |
|---|---|---|
| "time to review" | `mastery_band` is not empty, and `review_due` or `review_date` is no later than the device's time | yes, unless `no_tasks` is true |
| "mastered" | `mastery_band` is not empty | yes, unless `no_tasks` is true |
| "needs the tutor" | `no_tasks` is true | no |
| "in progress" | `evidence_count` is greater than zero | yes |
| "ready to start" | every prerequisite of the skill among the module's skills with the assessability `verdict` has a non-empty `mastery_band`, a true `tasks_passed` or a true `no_tasks`, or there are no such prerequisites | yes |
| "locked" | the rest; the map names the prerequisites that have none of these yet | no |

- A mastered prerequisite whose time to review has come does not lock the skill. Nor does a prerequisite with a rubric or one not assessed, nor an anchor skill.
- A prerequisite with `tasks_passed` and an empty `mastery_band` opens the skill and stays "in progress" itself, and its line stays grey: `api` counts the tasks passed, the same fact the engine reads, and "mastered" stays the model's. A skill's own `tasks_passed` changes none of its state.
- A skill with `no_tasks` is one the deployment can give the learner's age category none of the tasks of: each of them is read by the tutor, which the deployment does not admit for that category yet. Unless the model has mastered it, it "needs the tutor" whatever its evidence, grey as a locked skill with an icon of its own; mastered, it keeps "mastered" or "time to review". Either way it cannot be chosen, and its card says why in place of "Practise". As a prerequisite it counts, so that the skills after it are not locked for good, and its line stays grey unless it is mastered.
- A skill with evidence is open, even if its prerequisite is not mastered yet or has already lost "mastered": the learner has already worked on it.
- A skill with the assessability `rubric` has the mark "feedback by criteria", and one with `none` — "not assessed"; they have no state, and they can always be chosen.
- A skill with a verdict that the response does not name is like a skill without evidence.
- An anchor skill that the graph names and the response does not is "unknown", without a reason. The reason is shown only if it fits the holding: "not mastered" and "no evidence" — at "not held", "nobody teaches" and "taught only without a verdict" — at "unknown", and at "held" there is none. Of two records of the response about one skill, the first counts.
- A state is named by a word and an icon, not by color alone. The words are the package's table in `en` and `ru`, the icons are from the set Material Symbols; which ones exactly is in the words, icons and look below.

**An example on a synthetic graph.** The module `example/fair-shares` with the explanation language `en`; the graph as its open view gives it, and the tiers as `skill_tiers`:

```yaml
tiers: [Counting, Sharing]
skills:
  count-objects: { title: Count objects, assessability: verdict }
  draw-shares: { title: Draw shares, assessability: none }
  halves: { title: Halves, assessability: verdict, prerequisites: [count-objects], teaches: [core.fractions-of-a-whole] }
  equal-groups: { title: Equal groups, assessability: verdict, prerequisites: [count-objects] }
  explain-sharing: { title: Explain how you shared, assessability: rubric, prerequisites: [count-objects], teaches: [core.division-with-remainder] }
  share-with-remainder: { title: Share with a remainder, assessability: verdict, prerequisites: [equal-groups, core.multiplication-table] }
  quarters: { title: Quarters, assessability: verdict, prerequisites: [halves, explain-sharing] }
# skill_tiers: count-objects 1, draw-shares 1, halves 2, equal-groups 2, explain-sharing 2,
#              share-with-remainder 3, quarters 3
```

A synthetic response of `GetSkillMap` at the device's time 2026-11-07T12:00Z, and what comes of it:

| Skill | Tier | From the response | On the map |
|---|---|---|---|
| `count-objects` | 1 Counting | `evidence_count` 9, `mastery_band` `b1`, `review_date` 2026-11-20 | "mastered" |
| `draw-shares` | 1 Counting | — | "not assessed" |
| `halves` | 2 Sharing | `evidence_count` 4, `mastery_band` empty | "in progress" |
| `equal-groups` | 2 Sharing | `evidence_count` 7, `mastery_band` `b1`, `review_due` | "time to review" |
| `explain-sharing` | 2 Sharing | — | "feedback by criteria" |
| `share-with-remainder` | 3 — without a name, by its number | `evidence_count` 0 | "ready to start": `equal-groups` is mastered, though its time to review has come, and an anchor skill does not lock |
| `quarters` | 3 — without a name, by its number | `evidence_count` 0 | "locked": it waits for `halves`; `explain-sharing`, with a rubric, does not hold it back |

| Anchor skill | From the response | Where on the map |
|---|---|---|
| `core.multiplication-table`, Multiplication table | `ANCHOR_SKILL_HOLDING_HELD` | before tier 1, a prerequisite of `share-with-remainder`: "held" |
| `core.fractions-of-a-whole`, Fractions of a whole | `ANCHOR_SKILL_HOLDING_NOT_HELD`, `ANCHOR_SKILL_REASON_NOT_MASTERED` | in the card of `halves`, as what it teaches: "not held" — the skill that teaches it is not mastered yet |
| `core.division-with-remainder`, Division with a remainder | `ANCHOR_SKILL_HOLDING_UNKNOWN`, `ANCHOR_SKILL_REASON_ONLY_UNASSESSABLE` | in the card of `explain-sharing`: "unknown" — only skills without a verdict teach it |

On the learner's view every skill but `quarters` can be chosen. On the adult's view `count-objects` also shows 9 pieces of evidence, the band `b1` by its title in the module manifest and the review date 2026-11-20, and `equal-groups` shows "time to review". Without the response of `GetSkillMap` the same seven skills stand in the same tiers, without states and without the marks of anchor skills, and the marks "not assessed" and "feedback by criteria" stay: they come from the graph.

### 3.3. The element `<novatrail-skill-map>`

A module's map enters its consumer as one element; the cognitive map's mosaic of areas is an element of its own, below:

| Member | Kind | What |
|---|---|---|
| `graph` | property | the open view of the graph, `open.SkillGraph` from `@altnovatrail/spec/formatv0/open`; `app` reads the bytes of `OpenView` by the format version |
| `tiers` | property | the tiers `skill_tiers`, `Readonly<Record<string, number>>` |
| `manifest` | property | the open view of the module manifest, `open.Manifest`: the module ID, the explanation language, the bands |
| `skillMap` | property | `GetSkillMapResponse` from `@altnovatrail/contracts`, or `null` — a map without state |
| `view` | attribute | `learner` — the learner's view, `adult` — the adult's view; without it or with another value — without choice and without the adult's details |
| `lang` | attribute | the language of the element's labels: found by truncating the tag, and if not found, English |
| `heading-level` | attribute | the level of the tiers' headings, from 2 to 6, and without it or with another value — 3 |
| `skillchoose` | event | a `CustomEvent` from the host, `bubbles` and `composed`, with a frozen `detail` `{ skill }` — the skill's full ID for the field `skill` of the request `ChooseNext`. Only on the learner's view, only with `skillMap` and only for a skill that is neither locked nor with `no_tasks`; the button "Practise" in the card sends it |
| `skillopen` | event | a `CustomEvent` from the host, `bubbles` and `composed`, with a frozen `detail` `{ skill }` — the full ID of the skill of the module whose card a tile or a chip opened, on every view, and again when a new `manifest` of another module leaves the card open on a skill of the same local ID; not on closing, not on another assignment, and not for an anchor skill. `app` then reads that skill's examples of `GetSkillExamples`, by its local ID, and loads their pictures |
| `examples` | property | `{ skill, state, tasks }` or `null`: the full ID of the skill the examples are of, `loading` while their pictures load or `ready`, and the examples in the order the card flips them, each `{ statement, lang }` — the statement's parts, a paragraph `{ text }` or a picture `{ picture, alt, width?, height? }`, `picture` the address `app` made, `null` where it did not come — and the statement's language. Drawn on the card of that skill alone; `null`, another skill or no task — no sheet |

- The map is drawn when there are `graph`, `tiers` and `manifest`, and it is updated on every assignment — in place, by skill ID; an assignment sends no events. There are no methods.
- **The examples of a skill** stand on a squared sheet in its card: with the tiers as columns, at the right of the card, its state, action and links at the left; with them as bands, after "Practise" or what the skill waits for, the links under it. Over the sheet "Example task · 1 of N" and the arrows Previous example and Next example, 44 × 44 CSS px, which flip round and keep the focus; one example has neither the count nor the arrows. On the paper the statement alone, its text and pictures in order, each picture at its `width` and `height`, narrower where the paper is; while `state` is `loading`, each picture's place is a skeleton of that size, its light sweeping under `(prefers-reduced-motion: no-preference)`, named "Loading the example" out of sight, and a picture with no size a skeleton across the paper; a picture `null` stands as its `alt`. A new skill starts from its first example. The element loads nothing: `app` gives the addresses.
- The element's types are in the package's declarations, and the package itself puts the element into `HTMLElementTagNameMap` and the event into `GlobalEventHandlersEventMap`. The data types are `@altnovatrail/spec` and `@altnovatrail/contracts`, at the same exact version as the tag of the submodule `spec`.
- The English titles of anchor skills the package embeds at build time from `format/schemas/shared-taxonomy.schema.json` of the format file of a release of `spec`, checked by `release-verify`, for each format version that its build reads; an unknown ID it shows as it is, with `lang="en"`.
- A tap, Enter or Space chooses a skill: its chain is lit and its card opens, and it is chosen for a session by the button "Practise" in the card: that button sends `skillchoose`. From the keyboard — Tab through the tiles.
- In code the element is its own, without a library. The tree is updated in place, by skill ID; the assignments of one task of the event loop are merged into one update. The words are the package's table in `en` and `ru`, the language is the attribute `lang`. The English titles of anchor skills are embedded from the format file of the release of `spec` that `scripts/taxonomy.ts` names, which a move to a tag moves: the recipe `taxonomy` checks the file by `release-verify` and pins its sha256, and `ci-lint` checks the table against the file. The styles are checked under a strict CSP, and the declarations by a trial consumer.

**The rule of the states, `./states`.** The module card on the home screen of `app` shows the same states and marks as the map, by the same rule, so the package gives it at a second entry point, `@altnovatrail/skill-map/states`:

```ts
import { type SkillStatus, skillStates } from "@altnovatrail/skill-map/states";
const statuses: ReadonlyMap<string, SkillStatus> = skillStates(graph, skillMap, new Date());
```

- In: the same `open.SkillGraph` as the property `graph`, the answer `GetSkillMapResponse` — required, not `null` — and the device's time. Out: each skill of the module, by local ID in the order of the graph, with one of eight values, named as the values of the shared tables of words and icons of the UI packages in `spec`: `time-to-review`, `mastered`, `in-progress`, `ready-to-start`, `locked`, `no-tasks` — the six states on the map —, and `feedback-by-criteria`, `not-assessed` — the marks. The words and icons of the eight are those tables', and `app` draws the card and its legend by them. The anchor skills are not in the result.
- It is the rule the element draws by, from `src/core/skill-states.ts`, and the element shows each skill the same value on the same data. It has neither the DOM nor the element: importing it registers nothing, and `sideEffects` does not name it. Nothing else of the core goes out.

### 3.4. The layout

The map is laid out by the package's own code, on the device, from the graph's open view and `skill_tiers`. The graphs of the first slice are small: `olympiad-tasks-1` — 21 skills in 3 tiers, `olympiad-math` — 19 in 3, `english-essays` — 6 in 4, and the example of olympiad mathematics in the format — 17 in 3 (`modules`, `v0.2.22` 4561af3; `spec/format/vectors/tiers/olympiad-math.yaml`).

**Columns or bands.**
- The tiers stand as columns from left to right when the map is at least n · 11 + (n − 1) · 3.5 rem wide for n tiers, n counted as two for a module of one tier, whose one column is no wider than 30 rem; otherwise as bands from top to bottom, whose tiles wrap. The element measures the map's width on every render and when it changes. Nothing ever scrolls sideways, and the map has no scroll container of its own: the page scrolls, and at 320 CSS px and at a zoom of 200 % the tiers are bands and wrap (WCAG 2.2, 1.4.10; sources 2.1).
- First stand the anchor skills, in a row, then tier 1, 2 and on — all there are; none is folded (Д3 in [run/DEBT.md](../run/DEBT.md)).
- A tier's heading is the word for tier and the number, and after them the tier's name from `tiers`, if it has one: "Tier 2 · Sharing", "Tier 3". The row of anchor skills has a heading of its own. The level of the headings is the element's attribute `heading-level`. Under a tier's heading stand "{mastered} of {count} mastered" and a square for each tile in its state's colour, hidden from the tree of accessibility; without state, the number of its skills.
- Above the map a legend, a list named "What the marks mean", names each state and mark the map shows, with the number of its tiles. While a skill "needs the tutor", a line under the list says why, by its icon.
- A tile is the skill's title with the `lang` of the explanation language, and for an anchor skill with `lang="en"`; the state or the mark is by a word and an icon, on the state's own fill. The target is no smaller than 44 × 44 CSS px.
- A sequential module has one skill per tier — by the same rule. It has no look of its own.

**The order in a tier.**
- Tier 1 — by the skill's local ID.
- Each next tier — by the average place of the skill's prerequisites among the module's skills; the place is the tile's number in its tier, from zero. On a tie — by ID.
- Anchor skills give no place, and in their own row they stand by ID. That row holds only the prerequisites of the module's skills; if the module has none, there is no row, and no heading of it either.
- IDs are compared by character codes. The order of the skills in the graph, the state and the choice do not change a tile's place.
- On data that the rule of tiers does not give: a skill without a tier in `skill_tiers` does not stand on the map, nor do the anchor skills needed only by it; a skill of a tier above 1 without prerequisites in the module stands at the end of its tier, by ID; there is a tier only with skills.

**The level in a column.** Down a column, in the order of the tier, a tile stands a gap of 0.5 rem below the one before it, or lower: with its middle at the mean of the middles of its prerequisites in the columns before, when they put it lower. The first column flows, and so does a tile without a prerequisite among the module's tiles. The core's `columnTops` gives the tops from the heights the element measured, and the element sets each tile's margin through the CSSOM.

**Choice and the card.**
- A tap, Enter or Space on a tile chooses the skill, and a repeated one, Close or Escape lets it go; one skill is chosen at a time. Any skill can be chosen, a locked one and an anchor skill too: the choice is not choosing the skill for a session, which is only by the button "Practise".
- The chosen skill's chain — every skill it builds on and every skill that builds on it, however far, the core's `chainOf` — is lit: its tiles keep their look, and lie over the chain's lines. Every other tile is dimmed, opaque, and lies under them.
- The card stands in the DOM right after the chosen tile — an `<li>` after the tile's `<li>` in its tier's list — and on the screen at the bottom of the window: as wide as the map, its two parts side by side, when the tiers are columns, and a sheet the window's width when they are bands. A tile is a disclosure button, with `aria-expanded` and `aria-controls` on the card. The map leaves room under its last tiles as tall as the card, and the chosen tile, and any tile the focus goes to, scroll above the card.
- In a skill's card: the title, the state or the mark, and the description; "Builds on" — a chip for each prerequisite; "Opens" — a chip for each skill for which it is a prerequisite; a chip shows the skill's icon and title, is named "title, state", and chooses that skill; "Teaches" — the anchor skills from `teaches`, with their holding; for the adult, also the number of pieces of evidence, the last practice, the mastery band and the review date; and Close, last.
- On the learner's view, with `skillMap`, a module's skill that is neither locked nor with `no_tasks` has the button "Practise": it sends `skillchoose`. A locked one has instead "Waits for" and the prerequisites that do not count yet. A skill with `no_tasks`, on either view, has instead the line why, by its icon, on a grey plate. An anchor skill has no button, nor has any skill on the adult's view, without `view` or with another value of it, or without the state.
- What `ChooseNext` answers is shown by `app`, and "nothing to give" too — its response can be empty when `api` has limited the pool to tasks without AI. After `skillchoose` the map waits for nothing.
- The card of an anchor skill — the title, the holding, the reason and the module's skills that need it.
- The choice lives in the element's memory and does not go outside. On an assignment of properties the element updates the tiles in place, by skill ID: the tile that has the focus and the chosen skill stay. If the chosen skill is no longer in the new data, the card closes. If the node that had the focus is gone — a tile, or the button "Practise" that "Waits for" replaced —, the focus goes to the tile of the same skill, and without it to the first tile of the same tier, and without that to the first tile of the map.

**Lines.**
- With the tiers as columns, every link has its line, under the tiles: from the middle of a prerequisite's right side into the middle of the skill's left side; an anchor skill's line leaves its tile's bottom, runs down the gap before the skill's column and turns into the tile's side. A line from a prerequisite mastered, due for review or held is green, the others grey.
- With the tiers as bands, only the chosen skill's chain has lines: from the middle of a tile's bottom edge into the middle of the next one's top edge.
- The chosen skill's chain is drawn again over the dimmed tiles, in the accent, 2.4 px, 3:1 at least against the map's ground (1.4.11), and under the chain's own tiles; the lines under the tiles fade. A tier's heading, its number mastered and the legend lie over the lines.
- A link is seen not by colour alone: by its line, and in words by the card's chips (1.4.1).
- In code the lines are cubic curves in two SVGs, their places recalculated after each render and by `ResizeObserver`, and no animation at all.

**The keyboard and the text alternative.**
- Each tile is a button in the Tab order: tier after tier, in the order of the layout — down a column, then the next. Enter or Space chooses the skill, the focus stays on the tile, and the next Tab stops are "Practise", the card's chips and Close: the card stands right after the tile (2.4.3). The card does not hide the focus (2.4.11); that nothing sticky of `app` — a header or a bar — covers it is for `app` to answer for.
- The text alternative is the DOM tree itself: a tier is a heading and a list of tiles, and a tile's accessible name is "title, state". The links of the chosen skill are named by words in its card. The SVGs of the lines are `aria-hidden`. The DOM order is the order on the screen (1.3.2).

The words — the word for tier in a heading, the number mastered, the legend's name, "Practise", "Builds on", "Opens", "Teaches", "Waits for", why a skill needs the tutor, "Close", the heading of the row of anchor skills — are the package's own table in `en` and `ru`; the strings and the icons are in the words, icons and look below.

**An example** — the module `example/fair-shares` of the states above, with its synthetic response of `GetSkillMap`:

| Tier | Tiles in order | Why this order |
|---|---|---|
| anchor skills | `core.multiplication-table` | only prerequisites; by ID |
| 1 · Counting | `count-objects` (0), `draw-shares` (1) | tier 1 — by ID |
| 2 · Sharing | `equal-groups` (0), `explain-sharing` (1), `halves` (2) | all three have one single prerequisite, `count-objects`, place 0: a tie, by ID |
| 3 | `share-with-remainder` (0), `quarters` (1) | `share-with-remainder` — the average of the place of `equal-groups`, 0, and an anchor skill gives no place; `quarters` — the average of the places of `halves` and `explain-sharing`, (2 + 1) / 2 = 1.5. Tier 3 has no name — only a number |

- **In columns** the map has seven lines: from `count-objects` to the three skills of tier 2, from `core.multiplication-table` down the gap before tier 3 and from `equal-groups` to `share-with-remainder`, from `explain-sharing` and `halves` to `quarters`. `equal-groups` stands level with `count-objects`, and `quarters` with its middle at the mean of the middles of `halves` and `explain-sharing`.
- **`quarters` is chosen** on the learner's view. Its chain is `count-objects`, `explain-sharing`, `halves` and itself, lit, with the four lines between them in the accent; `core.multiplication-table`, `draw-shares`, `equal-groups` and `share-with-remainder` are dimmed. The card: "Builds on" — Explain how you shared, Halves; the skill is locked: instead of "Practise" — "Waits for: Halves".
- **`share-with-remainder` is chosen.** "Builds on" — Multiplication table, Equal groups. The skill is "ready to start", and the button "Practise" sends `skillchoose` with `detail` `{ skill: "example/fair-shares/skill/share-with-remainder" }`.
- **`count-objects` is chosen.** "Opens" — Equal groups, Explain how you shared, Halves. Tab from the tile `count-objects` leads to "Practise", the three chips and Close, and then to `draw-shares`.

### 3.5. Ranks

- **There are no ranks on the map** — neither for a skill, nor for a module, nor for a learner. The map speaks of mastery by the six states on the map, and for the adult also by the mastery band, by its title from the module manifest. A rank is "a step by which the display names mastery", in the glossary of `spec`, and what this step is in NovaTrail is decided by О-13.
- **What О-13 holds of the map's detailing:**
  - there can be no overall rank of a learner: the level is per module, and the scales of the modules do not add up;
  - a module's rank is the number of the band in which the module's level stands, "rank k of N", a number without a name, as MathTrail tells its ranks ([`SPEC.md` of `mathtrail-standalone` at c6cbeb2](https://github.com/mathtrail/mathtrail-standalone/blob/c6cbeb2/SPEC.md)). There is no module level in `GetSkillMap`: it needs a field of the contract and a rule of `learner-model`;
  - a skill's rank is the number of its mastery band. It asks for no fields, but a skill that is taught only in the lowest band will not rise above "rank 1";
  - the recommendation is a module's rank, if О-13 decides that ranks are seen, and until then none.
- **How ranks will come.** An attribute of the element will turn them on: `app` sets it by the learner's presentation style, on both views of the map, and without the attribute there are no ranks. The map does not know the presentation style and does not read the profile. The attribute's name and the look of the rank will be named by the decision that comes after О-13, as a change of the element's agreement; how the presentation style holds ranks is decided by О-13, О-23 and `app`.

### 3.6. Tiers — what `spec` decided

- The tier of a skill without prerequisites among the module's skills is 1, and that of the others is 1 higher than the highest tier of their prerequisites in the module: the number of skills in the longest chain of prerequisites that ends with the skill. A prerequisite always stands a tier lower, and there is no link from a higher tier to a lower one. There is no limit to the number of tiers. Anchor skills give no tiers.
- The names of the tiers are the optional list `tiers` in the graph, in the explanation language: the first name is that of tier 1. A tier without a name is shown by its number, and a name beyond the last tier names nothing.
- The tiers are computed by `module-kit` when it builds the package, and it puts them into the canonical view, `skill_tiers`; the tier vectors are in `format/vectors/tiers/` of `spec`. The tiers reach the map from `api` in the response of `GetSkillGraph`, beside the graph's open view. The map does not compute tiers.
- The graph is not fitted to the map's drawing, as MathTrail kept its chains within the three layers of its map ([`SPEC.md` of `mathtrail-standalone` at c6cbeb2](https://github.com/mathtrail/mathtrail-standalone/blob/c6cbeb2/SPEC.md)). The map may fold the distant tiers into a row instead, which is deferred — Д3 in [run/DEBT.md](../run/DEBT.md).
- In the first slice there are few tiers: 3 in `olympiad-tasks-1` and `olympiad-math`, 4 in `english-essays` (`modules`, `v0.2.22` 4561af3) and 3 in the example of olympiad mathematics in the format (`spec/format/vectors/tiers/olympiad-math.yaml`).

### 3.7. Build, dependencies and publishing

What `spec` and the detailing decided for the package's code.
- **No framework.** The package is a web component: it needs no framework, and each consumer chooses its own itself. During development `app` links in the package's working copy, and only an exact version goes into a release. The second consumer — `site`, from stage 3 — gets a second build of the same package.
- **Dependencies.**
  - The data types are `@altnovatrail/spec` and `@altnovatrail/contracts`, at an exact version, the same as the tag of the submodule `spec`. `@altnovatrail/spec` is declarations alone, and it is in `dependencies`: the element's declarations refer to its types. `@altnovatrail/contracts` is the code of protobuf-es with a runtime, and it is in `devDependencies`: the package takes from it only `import type`, and the values of the enums are its own constants.
  - The icon set `@iconify-json/material-symbols` is in `devDependencies`, at an exact version, and only the package's own icons are embedded at build time.
  - The English titles of anchor skills come from the format file of a release of `spec`, checked by `release-verify`.
  - Only licenses compatible with Apache-2.0; the licenses of the lock file are checked by the recipe `licenses-check-repo` of `spec` in the repository's own `ci-licenses`.
- **Development tools.** The kind of the devcontainer is `typescript`, and `.devcontainer/` is what the template of the tag of `spec/` builds for that kind; the code adds no tool of its own to it. Biome is the formatter and the linter, `tsc` builds into `lib/` without a bundler, and Vitest runs the tests in Node and the element's in Chromium, WebKit and Firefox; their versions are in `package.json`. The package has five entry points — the map, `.`, the mosaic, `./mosaic`, the map of a week, `./week`, the rule of the states, `./states`, and the counts of the mosaic and of a week, `./mosaic-counts` —, and the core without the DOM, `src/core/`, is a `tsc` program of its own, outside `exports` but for those two entry points; neither imports the DOM or an element, which the release's check of the archive holds. The element is its own code, without a library. `.devcontainer/Dockerfile` has three stages: `toolchain-core` — Node, just, Go and buf —, which the release and the checks without a browser run in; `toolchain` on it, with Chrome Headless Shell, WebKit and Firefox from the image of Playwright and their system packages, which apt takes from the snapshot of the Ubuntu archive alone, for `ci-test` and `ci-engines`; and `devcontainer`. The image and the browsers' revisions are pinned in the Dockerfile, and `playwright` in `package.json` is the image's version. The browsers are named exceptions to the rule of licenses, and so is axe-core, which runs in them. `devcontainer.json` sets `shutdownAction` to `none`: closing the window leaves the container running, since the orchestrator's executor works in it by `docker exec`. A container built by an older Dockerfile than the tree's is Д12.
- **The demo.** The map is tried by hand on the page `demo/`: `just demo` — a Vite server on the computer, `just demo-build` — a static build for a tablet. The graphs are the example, a graph of its own of eight tiers, the modules of the first slice from the release of `modules` and the tier vectors of `spec`, by pinned digests; the mosaic beside the map gathers the first slice's modules with synthetic states, a month's window and skills that need the tutor, and lists what a skill's window asks for; under it the map of a week of the same modules and state, the week before it with up to three skills mastered since, the same, or none, the goal's area or none, a row pressed, and what the week gave by `weekCounts`; `just demo-pin` checks the module index by `release-verify` and pins its sha256. The demo goes neither into the package nor into the release.
- **Tests and coverage.** The code comes with its tests, the coverage goes to Codecov, and a merge waits for `codecov/patch` at no less than 90 % of the changed lines. The README carries status badges. The checks are the recipes `ci-lint`, `ci-test`, `ci-engines`, `ci-vuln` and `ci-licenses` for the shared `typescript.yml` of `.github`, and locally `just ci`. Every reference to a shared workflow of `.github` in `.github/workflows/` is pinned to one release by its SHA, and Dependabot raises them as one group, `shared-workflows`. The jobs take the images of the stages from the cache of GitHub Actions by the hash of `.devcontainer/Dockerfile`, which only a push to `main` saves ([`typescript.yml` of `.github` at v0.1.30](https://github.com/altnovatrail/.github/blob/v0.1.30/.github/workflows/typescript.yml)): on a miss "TypeScript / toolchain" builds both for the checks of TypeScript — "lint", "vuln" and "licenses" in `toolchain-core`, "test" and "engines" in `toolchain` —, and "Documents / docs-check-repo" takes its own image of `toolchain-core` ([`documents.yml` of `.github` at v0.1.31](https://github.com/altnovatrail/.github/blob/v0.1.31/.github/workflows/documents.yml)). "TypeScript / engines" is the element's tests in WebKit and Firefox, by `ci-engines`, beside "TypeScript / test" in Node and Chromium with the coverage, which v8 counts in Chromium alone ([`resolveProjects.ts` of Vitest at v5.1.0](https://github.com/vitest-dev/vitest/blob/v5.1.0/packages/vitest/src/node/projects/resolveProjects.ts)). The rules that the tests check first: the states on the map, the order in a tier, the level in a column, the chain and the lines — on synthetic graphs, like the example `example/fair-shares`.
- **Release and publishing.** Everything that `skill-map` puts out is the files of one GitHub release with the signature of the shared `release.yml` of `.github`, and the same package file goes to npm, `@altnovatrail/skill-map`. `app` accepts the package from npm when `release-verify-npm` has accepted the lock file, in CI of the pull request that changes it. It is built by its own `release.yml` on the shared `release.yml` of `.github`, at the release of the other references, which builds the stage `toolchain-core` alone; the line 0.1; the recipe `release-files` with a check of the archive and a trial consumer; a trial run without publishing on every pull request. The releases are immutable, and the ruleset `v-tags` holds the tags `v*`.
- **Installing.** A consumer takes the package from npm at an exact version, `npm install --save-exact @altnovatrail/skill-map@<version>`, and beside it the packages of `spec` whose types the element's contract is in: `@altnovatrail/spec` at the version the package has in its `dependencies`, `npm install --save-exact --save-dev`, and `@altnovatrail/contracts`, the consumer's own, at the same version. Importing `@altnovatrail/skill-map` registers `<novatrail-skill-map>`, importing `./mosaic` registers `<novatrail-skill-mosaic>`, importing `./week` registers `<novatrail-skill-week>`, and importing `./states` or `./mosaic-counts` registers nothing. A pull request of the consumer that changes the lock file runs `just -f spec/justfile release-verify-npm package-lock.json` from a checkout of `spec` at a tag: it takes the archive from the registry only if it is the same bytes as the file of `skill-map`'s release, signed by the shared `release.yml` of `.github` at the call of `skill-map`'s `release.yml` on `main`. README.md has no section on installing: it says only what the component is and where it stands.
- **License and access** — Apache-2.0; all the organization's repositories are public.

### 3.8. Words, icons and look

The standard is WCAG 2.2 AA with 2.5.5 and 2.3.3.

**Words** are the package's own table, `src/element/words.ts`. The language is the element's attribute `lang`: the tag is looked up by truncation, and one not found means English. The places of the templates are in curly braces; the number in "answers" and in a tier's number of skills takes the CLDR form of its language. In the card, an anchor skill's reason stands as a sentence of its own, its first letter capital.

| Key | `en` | `ru` |
|---|---|---|
| a tier without a name | Tier {tier} | «Ярус {tier}» |
| a tier with a name | Tier {tier} · {name} | «Ярус {tier} · {name}» |
| the row of anchor skills | Skills from other modules | «Навыки других модулей» |
| "time to review" | Time to review | «Пора повторить» |
| "mastered" | Mastered | «Освоено» |
| "in progress" | In progress | «В работе» |
| "ready to start" | Ready to start | «Можно начинать» |
| "locked" | Locked | «Ещё закрыт» |
| "needs the tutor" | Needs the tutor | «Нужен наставник» |
| "feedback by criteria" | Feedback by criteria | «Отзыв по критериям» |
| "not assessed" | Not assessed | «Без оценки» |
| "held" | Held | «Владеет» |
| "not held" | Not held | «Не владеет» |
| "unknown" | Unknown | «Неизвестно» |
| the reason "not mastered" | a skill that teaches it is not mastered yet | «не освоен навык, который ему учит» |
| the reason "no evidence" | no skill that teaches it has answers yet | «у навыков, которые ему учат, ещё нет ответов» |
| the reason "nobody teaches" | no module teaches it | «ему не учит ни один модуль» |
| the reason "taught only without a verdict" | only skills without a verdict teach it | «ему учат только навыки без вердикта» |
| "Builds on" | Builds on | «Опирается на» |
| "Opens" | Opens | «Открывает» |
| "Teaches" | Teaches | «Учит» |
| "Needed by" — for an anchor skill | Needed by | «Нужен для» |
| holding with a reason | {holding} — {reason} | {holding} — {reason} |
| an anchor skill that a skill teaches | {skill} — {holding} | {skill} — {holding} |
| the legend's name | What the marks mean | «Что значат отметки» |
| a tier's number mastered | {mastered} of {count} mastered | «Освоено {mastered} из {count}» |
| a tier's number of skills, without state | one: {count} skill; other: {count} skills | «one: {count} навык; few: {count} навыка; many: {count} навыков; other: {count} навыка» |
| "Close" | Close | «Закрыть» |
| the sheet of examples | Example tasks | «Примеры задач» |
| one example | Example task | «Пример задачи» |
| an example of more | Example task · {at} of {count} | «Пример задачи · {at} из {count}» |
| the arrows | Previous example; Next example | «Предыдущий пример»; «Следующий пример» |
| a picture that loads | Loading the example | «Пример загружается» |
| "Practise" | Practise | «Заниматься» |
| "Waits for" | Waits for: {skills} | «Ждёт: {skills}» |
| why a skill needs the tutor, under the legend and in the card | Its tasks need the tutor, not open for this profile yet | «Задачи этого навыка читает наставник — для этого профиля он пока недоступен» |
| answers | one: {count} answer; other: {count} answers | «one: {count} ответ; few: {count} ответа; many: {count} ответов; other: {count} ответа» |
| the last practice | Last practised {date} | «Последнее занятие: {date}» |
| the mastery band | Mastery band: {band} | «Полоса освоения: {band}» |
| the review date | Review on {date} | «Повторить {date}» |

Between the parts of a tile's accessible name stands ", " in both languages. The titles of the module's skills and the names of the tiers are in the module's explanation language, and those of anchor skills are English, with `lang="en"`. The words of the six states, the two marks and the line why a skill needs the tutor are shared: they stand in the shared table of words of the UI packages in `spec`, as `src/element/words.ts` has them, and the legend of the module card of `app` shows them too, by the values of `./states`. The map has no other words that another package shows.

**Icons** are Material Symbols, Rounded, outlined, `material-symbols:<base>-outline-rounded`, from `@iconify-json/material-symbols` at the version of `package.json`; a new version comes only by a row of COORDINATION.md of `spec`, together with `canvas` and `app`, and Dependabot does not raise it. The icons of the six states and the two marks are shared: they stand in the shared table of icons of the UI packages in `spec`, as `src/element/icons.ts` has them, and the module card of `app` shows them too. The three of the holdings of an anchor skill stand for meanings of `skill-map` alone, no value of another package takes an icon of the map, and none is mirrored right to left.

| Meaning | Base |
|---|---|
| "time to review" | `update` |
| "mastered" | `check-circle` |
| "in progress" | `timelapse` |
| "ready to start" | `lock-open-right` |
| "locked" | `lock` |
| "needs the tutor" | `hourglass-empty` |
| "feedback by criteria" | `rate-review` |
| "not assessed" | `remove-done` |
| "held" | `verified` |
| "not held" | `radio-button-unchecked` |
| "unknown" | `question-mark` |

The icon stands before the word — on the tile and in the card —, is hidden from the accessibility tree and has the colour of the state's word. A chip of the card shows the icon and the title, its word clipped out of sight in its name. On a tile the label is always visible, and the name is its text.

**The theme** is set by CSS custom properties: they are inherited from the parent, and the element reads them inside its own tree, as `canvas` does (sources 2.3):
- `--novatrail-skill-map-paper` — the ground of the map, of the headings and of the card, by default `#fff`;
- `--novatrail-skill-map-ink` — the text on the paper: the headings, the legend, the card, `#1d1d1f`;
- `--novatrail-skill-map-accent` — the ring of the chosen tile, the chain's lines, "Practise" and the focus ring; `#1d4ed8`, 6.7:1 against white;
- the default stands at each `var()`, not in `:host`. An invalid value does not give the default: the property computes to `unset`, the text takes the host's color, and the background is transparent;
- each state, mark and holding has colours of its own, the package's, in `src/element/styles.ts`: a fill, a frame and the colour of its word and icon, each word 4.5:1 at least on its fill; the squares of the tiers and the legend have the colours of `app`'s module card. The text of a tile, a chip and the card's grey plate is the package's own `#1d1d1f`, not the ink, which a dark theme would make light on the light fills. A skill that needs the tutor has the colours of a locked one, and its square a ring, as on `app`'s card. A dimmed tile is `#fafafb` with its text `#6e6e73`, 4.9:1. An anchor skill's tile has a dashed frame;
- in the forced colors mode the colors are the system ones: the tiles, the chips and "Practise" — ButtonFace, ButtonText and ButtonBorder, the chosen tile — Highlight and HighlightText, the chain's tiles — a Highlight border, the dimmed — GrayText, the map, the headings and the card — Canvas and CanvasText, the lines GrayText and the chain's Highlight; the paper of the examples Canvas framed in CanvasText, its arrows ButtonFace and ButtonText, a skeleton framed dashed in GrayText and still.

The package checks the contrast of the defaults itself, by axe-core in the tests. The contrast of a theme that the consumer sets is the consumer's: `app` checks its own colors.

**Targets and wrapping.** A tile, a chip, "Practise", Close and the arrows of the examples are no smaller than 44 × 44 CSS px. The sizes are in `rem` and `em`, and the text grows with the page zoom; a long title wraps, and at 320 CSS px nothing scrolls sideways. The focus ring is 3 px of the accent with an offset of 2 px, `:focus-visible`.

**Motion.** None but the light across a picture's skeleton of the examples, as across `app`'s, and only under `(prefers-reduced-motion: no-preference)`: no transition and no other animation, for the lines too.

**Declared nonconformances** — none: axe-core with the tags of WCAG 2.0, 2.1 and 2.2 A and AA finds no violations on any view and in any language, and the tests hold what axe does not see: the targets, the wrapping, the theme, the forced colors, motion and the focus. The package answers that its card does not hide the focus (2.4.11). What `app` answers for, not the package: that a sticky header of its own does not cover the focus, and the contrast of its own theme. What a trial on a device finds goes here — the criterion, what there is instead and when it goes away; the trial is Д4 of [run/DEBT.md](../run/DEBT.md).

### 3.9. The mosaic of areas, `<novatrail-skill-mosaic>`

The mosaic shows every skill of a profile across its modules, grouped by areas, for a consumer's cognitive map; `app`'s tab Skills is a profile of abilities of its own and does not take it. The screen around it — the title line, the tabs, the key under the map, the skeleton while it loads and the map of a profile with no module — is the consumer's, and so is the goal for the tutor, which the mosaic neither shows nor changes. The look is the cognitive map's of the interface mockup of `spec`, `draft/mockup/CognitiveMap.dc.html`, and its cells are those of `app`'s module card.

**The element.** Importing `@altnovatrail/skill-map/mosaic` registers it; importing `.` does not.

| Member | Kind | What |
|---|---|---|
| `modules` | property | the modules of the map, `MosaicModule[]`: each the open view of its manifest, `open.Manifest`, and of its skill graph, `open.SkillGraph`, its `skill_tiers` and its `skill_areas` of `GetSkillGraph` — what `app` takes by the digest of the module's current version |
| `cognitiveMap` | property | `GetCognitiveMapResponse` from `@altnovatrail/contracts`, or `null` while there is none |
| `selected` | property | the full ID of the skill whose cell is selected, or `null`; the consumer sets it to open a skill, and the learner's tap sets it too |
| `lang` | attribute | the language of the element's words and of the areas' titles, found by truncating the tag, and English otherwise |
| `heading-level` | attribute | the level of the areas' headings, from 2 to 6, and without it or with another value — 2; a window's title is one level below, 6 at most |
| `skillselect` | event | a `CustomEvent` from the host, `bubbles` and `composed`, with a frozen `detail` `{ skill }` — the full ID of the cell the learner selected, or of the skill a window's step or link opened, or `null` when the learner closed the window; an assignment of `selected` sends none |
| `skillchoose` | event | the same kind of event as the module map's, `detail` `{ skill }`: the learner pressed the window's practice — "Practise", "Practise more", "Review" or "Write"; `app` starts the skill as it does the module map's choice |

- It draws nothing — no node and no height — until it has `cognitiveMap` and, among `modules`, the graph of each module the answer names, so that the mosaic does not grow as the graphs come; an answer with no module draws nothing either. Once drawn, it keeps what it drew while a new answer waits for a graph, and `cognitiveMap` set to `null` takes it away. The assignments of one task of the event loop are merged into one update, in place, by the area's code and the skill's full ID, and the focus stays where it was.
- The types are in the package's declarations: `NovatrailSkillMosaic`, `MosaicModule`, `SkillSelect`, `SkillSelectEvent`, `SkillChoose` and `SkillChooseEvent`, the element in `HTMLElementTagNameMap` and `skillselect` and `skillchoose` in `GlobalEventHandlersEventMap`.
- The element fetches nothing and keeps nothing; whether a skill has tasks for the profile it reads of `no_tasks` of the answer.
- The theme is the module map's three custom properties: the paper is the cards' ground, the ink their words, the selected cell's frame and the anchor's diamond, the initials' and the counts' greys mixed of the two, and the accent the path's ring, the window's actions and the focus ring.

**A cell is a skill of its own module.** The module format gives a skill a full ID that begins with its module's ID, so two modules never share a skill: each skill of each module is a cell of its own, and modules meet only through anchor skills, which a cell marks. Its state or mark is the module map's, by the same rule, from the module's record of the answer and its graph; a skill with a rubric or not assessed has no state and is drawn by its mark. A module the answer names twice stands by its first record, and a graph given twice by the first of its module's ID. A skill without a tier stands nowhere, as on the module map.

**Areas.** A skill's area is its `skill_areas`; with none — a package of a format before areas — the graph's own `area`; with none, the fallback area of its module's subject. The closed list is `format/areas.json` of `@altnovatrail/spec`, at the version of `package.json`, which the package imports: it gives each area's title in `en` and `ru` and each subject's fallback. A code the list does not know gives way to the next of the three, and with none known the skill stands in the area its package names, titled by its code.
- The areas stand in the order of the list, only those with cells, a code the list does not know after them.
- In an area the cells stand by tier, then by the module's ID, then by the skill's local ID, compared by code units — the engine's order of an area's skills —, with a gap of 0.625 rem before the first cell of each next tier.
- An area's heading line: its initial, the shortest beginning of its title that no other area shown shares, "Lo", "La", "N", not read; its title, a heading of the level `heading-level`; "+N this month" when N is above zero; and "m of n mastered", with " · k by criteria" when there are any — one line, as the mockup's: a skill not assessed is counted in no heading, and its cell, white and framed, and its name say it is not assessed. Under it a bar of the area's cells: a part for those mastered, due for review, in progress and ready to start, each as long as its share, the rest the ground; it is hidden from the tree of accessibility.

**Counts.** "Mastered" is a cell mastered or due for review; n counts the cells with a verdict, k those with a rubric and j those not assessed; "due" the cells due for review. The month's gain, of the whole map and of each area, is the cells mastered now less the cells among `window_start.mastered_skills`; without `window_start` there is none, and the element shows none. `./mosaic-counts` gives the consumer these counts by one function, `mosaicCounts(modules, cognitiveMap, now)`: the whole map's and each area's by its code — those not assessed among them, which the element does not draw. It takes no goal: how far the goal's area is, `app` reads of its own profile of abilities. It imports neither the DOM nor an element, nothing but the core and the list of areas.

**The path and the anchors.**
- The path to a skill is its prerequisites in its module that are not mastered, however far, and the skill itself unless mastered, by tier, module and ID; a prerequisite mastered, with no tasks for the learner, with a rubric or not assessed ends the walk. With a cell selected the cells on its path are ringed in the accent, their names saying "needed for "…""; the skill itself is not ringed, and with no cell selected no cell is.
- A skill that teaches an anchor skill has a black diamond at its cell's corner, and its name says "an anchor skill".

**A cell.** A button of 2.75 by 2.75 rem, in a list per area, with `aria-haspopup` `dialog` and `aria-expanded` true while its window is open; inside it the square of its state's fill and its icon, and its name, clipped out of sight: the title in its module's explanation language, with `lang` where it differs from the words', the state or mark, then its marks, ", " between them. A tap, Enter or Space selects it and opens its window; the selected cell has a frame of 3 px in the ink. Tab goes through the cells, area after area.

**A skill's window.** A modal `<dialog>` in the shadow root, named by its title, opened by the selected skill — the learner's tap or `selected` — and closed by Escape, a tap outside it, Close or `selected` set to `null`; while it is open the rest of the page is inert, the focus goes to its top and, when it closes, back to the cell of the skill it showed. From top to bottom, as the mockup's pop-over of a skill:
- "area · module", the skill's title, a heading, and Close, ×, whose name and tooltip — white on `#1d1d1f`, under it — say "Close";
- a tag of its state, its square and word;
- for a skill that teaches an anchor skill, "An anchor skill: several subjects teach it. Mastered in one, it counts in all.", and under "Taught in other modules too" the skills of the other modules of the map that teach the same anchor skill, each a link with its state's swatch and its module's title; when no other module of the map teaches it, the note alone.
- for a skill not assessed, that its tasks give no verdict, so nothing counts it mastered;
- "First master — N skills": the path to it, its own cell left out, each step its number, title and state and a button that opens the step's window; with no path, and always for a skill not assessed, "Builds on": its prerequisites in its module, then for each anchor skill among them the skills of the map that teach it, or, when none does, the anchor skill's title with a diamond and no link, or "Nothing — a place to start";
- "Opens": the skills of its module that build on it and those of any module that build on an anchor skill it teaches, each a link, or "The top of its area";
- the practice, the window's one action: "Practise", "Practise more" once mastered, "Review" when due, "Write" by criteria, or "Locked for now", which does nothing and takes no focus; a skill with no tasks for the profile has none, and in its place the hourglass and "Its tasks need the tutor, not open for this profile yet". The window offers no goal: a goal is an area, not a skill, and `app` sets it elsewhere.

A step or a link selects its skill: its window takes the place of the one before, and the cells' rings follow it. Data that change while a window is open redraw it in place, the focus on the same button, or at the window's top where that button is gone. While the element is not shown — a hidden tab — no window opens, since a modal one unseen would leave the page inert: a skill selected then opens its window at the element's first update once it is shown, and so does one whose element leaves the page and comes back.

**Where the window stands.** From 600 CSS px wide it hangs: where the areas stand in two columns, over the other column, at its outer edge, its top at the top of the skill's card, or on the last row its bottom at the card's bottom; in one column under the card at its right edge, or over the last card; always inside the viewport, and 23.25 rem wide, no wider than the card. Below 600 it is a sheet from the bottom, the whole width, at most 78 % of the window high, the page dimmed behind it. The 600 is `app`'s, so one screen has one rule. A script places it from the boxes of the card and the grid — a modal dialog stands in the top layer, where no style can place it by its card —, again as the window is resized or scrolled, and sets the sheet by an attribute rather than a media query, which WebKit was seen to keep in an adopted sheet from before a resize.

**Look.** Each size runs along one line from the phone's, at a window 390 CSS px wide, to the iPad's, at 1194, and holds beyond them, by `clamp()` in rem — the square 34 to 40 px, its icon 15 to 18, the gap between cells 0 to 4, the area's padding, radius, heading and initial, the window's padding and its buttons 48 to 44 px high —, so nothing jumps as the window narrows. The areas go from one column to two where the element is 45.75 rem wide or more, two areas of 360 px and their gap, by a container query on the element's own width: it takes the width its consumer gives it; and the window goes from a pop-over to a sheet below 600 CSS px. The states' fills, icons and frames are those of `app`'s cells — mastered `#30a14e` with a white tick, due `#ff9f0a`, in progress `#0a84ff`, ready `#b9d7ff`, locked and with no tasks `#e5e5ea`, the latter ringed `#aeaeb2`, by criteria `#f7f0fc` framed `#7a2ea8`, not assessed a frame alone —, their icons strokes in a 12 × 12 box, `src/element/cell-icons.ts`. The window's paper, words and accent are the theme's: its buttons and the step numbers in the accent, its notes, steps and links on the ink mixed 5 % into the paper. With forced colors a square is framed in CanvasText, the rings and the selected cell are Highlight outlines and the diamond CanvasText; the window is framed in CanvasText, its step numbers are Highlight, its buttons bordered in ButtonText. The styles are one adopted sheet, checked under a strict CSP: the share of a state in a bar and the window's place go through the CSSOM; nothing moves.

**Words** — the element's own, in the package's table beside the map's, and the states' and marks' words are the map's:

| Key | `en` | `ru` |
|---|---|---|
| mastered of an area | {mastered} of {count} mastered | «Освоено {mastered} из {count}» |
| by criteria | {count} by criteria | «{count} по критериям» |
| the month's gain | +{count} this month | «+{count} за месяц» |
| the goal's star on a week's row | The goal | «Цель» |
| an anchor skill | an anchor skill | «навык-опора» |
| on the selected skill's path | needed for "{skill}" | «нужен для «{skill}»» |
| a window's place | {area} · {module} | «{area} · {module}» |
| an anchor skill's note | An anchor skill: several subjects teach it. Mastered in one, it counts in all. | «Навык-опора: ему учат несколько предметов. Освоенный в одном, он засчитывается во всех.» |
| the other modules' skills | Taught in other modules too | «Ему учат и другие модули» |
| a skill not assessed | Not assessed: its tasks give no verdict, so nothing counts it mastered. | «Без оценки: задачи этого навыка не дают вердикта, и освоенным его не считают.» |
| the path | First master — {count} skill / skills | «Сначала освоить — {count} навык / навыка / навыков» |
| nothing before it | Nothing — a place to start | «Ничего — с него можно начать» |
| nothing after it | The top of its area | «Вершина своей области» |
| an anchor skill no module teaches | an anchor skill no module here teaches | «навык-опора, которому здесь не учит ни один модуль» |
| the practice | Practise · Practise more · Review · Write · Locked for now | «Заниматься · Ещё позаниматься · Повторить · Написать · Пока закрыт» |

The state of a skill, "Needs the tutor" and its line why, "Builds on", "Opens" and "Close" are the module map's words.

**An example** — two synthetic modules, the tests' `example/fair-shares` with its areas and `example/odd-one-out`, a package before areas whose graph names them: logic gathers Группы, Лишний and Если — то, "Lo", "2 of 3 mastered", "+2 this month"; numbers gathers six cells of both modules, Правда и ложь among them by its subject's fallback, and Quarters, which selected rings Halves on its path.

### 3.10. The map of a week, `<novatrail-skill-week>`

The tab Progress of the cognitive map of `app`, and later of `site`, shows how the map grew week by week: a week bar with its slider and its play, a chart of the skills mastered, and the map of the week chosen, which is this element. The week bar, the chart, the play, the card and its title around the map, the skeleton while the history loads, "No history yet" and the failure to read it are the consumer's. The look is the week's map of Progress in the interface mockup of `spec`, `draft/mockup/CognitiveMap.dc.html`, its cells the mosaic's.

**The element.** Importing `@altnovatrail/skill-map/week` registers it; importing `.` or `./mosaic` does not.

| Member | Kind | What |
|---|---|---|
| `modules` | property | the modules of the map, `MosaicModule[]`, as the mosaic takes them: each its manifest, graph, `skill_tiers` and `skill_areas` |
| `week` | property | the week to draw, `HistoryWeek` of `GetMapHistoryResponse.weeks` from `@altnovatrail/contracts`, or `null` while there is none |
| `previousWeek` | property | the week before it in the same answer, by which the cells mastered in the week are ringed; `null` for the answer's first week, which rings none |
| `goal` | property | the code of the area of the goal for the tutor, the one item of `Profile.goal`, or `null` with no goal; an empty string or anything but a string is no goal. Its row has a star in place of its initial |
| `area` | property | the code of the area whose row is pressed, or `null`; `app` sets it to the area its chart shows, and the learner's press sets it too |
| `lang` | attribute | the language of the counts and of the areas' titles, found by truncating the tag, and English otherwise |
| `areaselect` | event | a `CustomEvent` from the host, `bubbles` and `composed`, with a frozen `detail` `{ area }` — the code of the area whose row the learner pressed —, on every press, the row already pressed too; an assignment of `area` sends none |

- It draws nothing — no node and no height — until it has `week` and, among `modules`, the graph of each module the week names; a week with no module draws nothing either. Once drawn, it keeps what it drew while a new week waits for a graph, and `week` set to `null` takes it away. The assignments of one task of the event loop are merged into one update, in place, by the area's code and the skill's full ID: the focus stays where it was, and a cell keeps its node, so its fill can follow the new week.
- The types are in the package's declarations: `NovatrailSkillWeek`, `MosaicModule`, `AreaSelect` and `AreaSelectEvent`, the element in `HTMLElementTagNameMap` and `areaselect` in `GlobalEventHandlersEventMap`.
- The element fetches nothing and keeps nothing; the play is `app`'s, which gives it the next week and the one before.
- The theme is the module map's three custom properties: the paper the rows' ground and the ring's gap, the ink their words, and the accent the goal's star, the ring, the frame of the row pressed on a phone and the focus ring.

**A week's cells.** A week of `GetMapHistory` has the same shape as the answer of `GetCognitiveMap`, and its cells are the mosaic's, by the same code: a cell a skill of its own module, its area, order and state or mark by the mosaic's rule. A past week is read at the earliest its end can be, seven days less an hour after `begins_at`, whatever the clocks did in it, and the current week at the device's time: the review date of a skill is read against that moment, and one due by the end but later than it the replay's `review_due` already gives, so a week of the past shows no review that fell due after it. A cell mastered in the week is mastered, due for review or not, at its end and not at the end of the week before — a skill lost and mastered again too, and one the week before has no state of; with no week before, no cell is. The goal for the tutor stars its area's row; the diamonds and paths of the mosaic are not drawn.

**A row.** One per area with cells, in the mosaic's order: a toggle button, `aria-pressed` true for `area`, in a list. Inside it, for the goal's area, "★" in a circle of the accent, an image named "The goal", with no number, or else its initial, the mosaic's, not read; its title; "N of M mastered" at the week's end, the mosaic's words, with no "by criteria" and no gain; and its cells, each a square of its state's fill, icon and frame, the mosaic's table, the cells mastered in the week ringed in the accent over a gap of the paper. Its name is its words, ", " read between them and not shown; its cells are hidden from the tree of accessibility: the count says what they show, and `app`'s week bar names what the week gave. A tap, Enter or Space presses it; Tab goes through the rows.

**Counts.** `weekCounts(modules, week, previous, goal, now)` of `./mosaic-counts`, `goal` the goal's area's code or `null`, gives `app` the week's counts: the whole map's and each area's by its code with `isGoal`, true for the goal's area alone — `mastered`, `graded`, `byCriteria`, `notAssessed` and `due` at the week's end, by the mosaic's rule —, and `gained`, the full IDs of the cells mastered in the week in the map's order, of the map and of each area, `null` without the week before. "+N this week" is the length of `gained`, and an empty list is a week with nothing new.

**Look.** Below 34 rem of the element's own width, about the width `app` gives it at a window of 600 CSS px, a row is a card of the paper, framed in it, its words over its cells and its count at the line's end; the row pressed is tinted with the accent, framed in it, its count in the accent mixed with the ink. From 34 rem, by a container query, a row is one line: the star or initial, the title over the count in a column of 9.375 rem, the cells after it, and the row pressed the ink mixed 6 % into the paper, its initial on the paper. Each size runs along the line from the phone's, at a window 390 CSS px wide, to the iPad's, at 1194, by `clamp()` in rem — a cell 15 to 22 px, its icon 11 to 12, the gap between cells 4 to 6, the initial 22 to 26, the row's padding and its frame 1.5 to 0 px, its least height 0 to 56 —, so nothing jumps as the window narrows. A cell's fill follows a new week in 0.3 s, at once under `prefers-reduced-motion`; nothing else moves. With forced colors a row and a square are framed in CanvasText, the row pressed in Highlight 3 px thick, the ring a Highlight outline. The styles are one adopted sheet, checked under a strict CSP, and no node has a style of its own.

**An example** — the synthetic modules of the mosaic's example, the week from 2 November against the week from 26 October: Logic, the goal's area, "★", "2 of 3 mastered", Лишний ringed; Numbers, "N", "2 of 6 mastered", Equal groups ringed, due for review; Language and Creativity, "0 of 0 mastered", a cell by criteria and one not assessed. The week from 26 October alone rings nothing, and shows Count objects mastered, its review due only on 4 November.

## 4. Sources

The records of the facts no run checks are in [sources.md](sources.md), and a claim here cites its one record by number, as `sources 2.1`; a library's documentation or code at a version, and the files of NovaTrail's and MathTrail's repositories at a tag or commit, are a link beside the claim. By topic:
- WCAG 2.2 for the layout — sources 2.1, for the look of the map — sources 2.2; forced colors and CSS custom properties — sources 2.3; observing the size — sources 2.4;
- the layout libraries — sources 3.1; typescript-eslint and TypeScript 7 — sources 3.2.
