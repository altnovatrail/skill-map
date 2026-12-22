# QUESTIONS.md — questions to the author of `skill-map`

Table 3 of [RUN.md](../RUN.md): the author's open questions that tasks leave.

- Never read whole: take the rows the task and its sections name — `grep -n '^| В11 ' run/QUESTIONS.md` — and those `grep -n` finds by the paths and parts it changes (RUN.md rule 2).
- A row is a question a task leaves open (RUN.md rule 9). Record the author's answer where it belongs — the task, a document or [DEBT.md](DEBT.md) — and delete the row.
- A row whose question opens with the mark «В реестр spec» is for `spec`: its session finds it on `main`. It leaves once `spec` has recorded it: the task that rests on it names its number.

## Table 3. Questions to the author

Numbers are not reused: next — В19.

| ID | Question | From | Options | Recommendation |
|---|---|---|---|---|
| В18 | «В реестр spec». `skill-map` raised `playwright` to 1.66.1 before the template of `spec`, whose kind `typescript` has an older image (R17): the image `mcr.microsoft.com/playwright:v1.66.1-noble` by its index digest and the revisions 1260 of Chrome Headless Shell, 2413 of WebKit and 1589 of Firefox in `.devcontainer/Dockerfile`; the list of system libraries is the same, so the snapshot of the Ubuntu archive stays. Does the template take it? | T916 of `spec` | (a) the template takes these lines, and the next move of a repository to its tag brings them; (b) the template keeps its version, and `.devcontainer/Dockerfile` here differs from its output by these lines | (a): one image for the repositories with browsers, and no difference to carry here |
