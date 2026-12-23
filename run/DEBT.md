# DEBT.md — technical debt of `skill-map`

Table 4 of [RUN.md](../RUN.md): what was put off on purpose, its risk, when to return.

- Never read whole: take the rows the task and its sections name — `grep -n '^| Д3 ' run/DEBT.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is what a task leaves open (RUN.md rule 9) and holds only what is open: drop a closed part, delete the row once closed.

## Table 4. Technical debt

Numbers are not reused: next — Д17.

| ID | Debt | From | Risk while open | When to return |
|---|---|---|---|---|
| Д3 | The distant tiers do not fold on the map: all tiers are always shown, as columns or bands (R06) | T08 | A module with many tiers makes a long page, and the chosen skill and its links leave the screen. The first slice has no more than four tiers | When a module — in `modules` or a third party's — has more than six tiers: decide the folding in a task of its own, as in the prototype (R49 spec) |
| Д4 | The map has not been tried by hand on a tablet or with a screen reader: the trial of T16 was on a computer, in Chrome | T16 | Touch, VoiceOver and NVDA on the map are checked only by tests by roles and axe-core in Chromium, WebKit and Firefox (R25). How a screen reader reads the tiles «title, state» and the card, and whether the targets are too small on a tablet, is not seen | With the device checks of `app`, when it puts in the skill map (epic E3 of the RUN.md of `app`), or sooner if the author tries `just demo-build` on a tablet |
| Д6 | The release trial runs on every pull request, without a filter of paths, and does not start in a pull request from a fork (R13, "Revisit") | T17 | CI minutes on a change of documents alone; a change from a fork does not try the release before the merge and is checked only by the release on `main` | When `skill-map` has forks or CI minutes get expensive |
