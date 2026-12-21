import { expect, test } from "vitest";
import { anchorTitle } from "./anchor-titles.js";

// The titles come from spec's dictionary of the shared taxonomy, in each language of the interface.

test("an anchor skill's title is in the words' language where the dictionary has it", () => {
  expect(anchorTitle("core.multiplication-table", "ru")).toEqual({
    text: "Таблица умножения",
    lang: "ru",
  });
  expect(anchorTitle("core.multiplication-table", "en")).toEqual({
    text: "Multiplication table",
    lang: "en",
  });
});

test("a language the dictionary has not gives the English title, with its own lang", () => {
  expect(anchorTitle("core.fractions-of-a-whole", "de")).toEqual({
    text: "Fractions of a whole",
    lang: "en",
  });
  expect(anchorTitle("core.fractions-of-a-whole", "constructor")).toEqual({
    text: "Fractions of a whole",
    lang: "en",
  });
});

test("an ID the dictionary does not know is shown as it is, in English", () => {
  expect(anchorTitle("core.not-in-the-taxonomy", "ru")).toEqual({
    text: "core.not-in-the-taxonomy",
    lang: "en",
  });
  expect(anchorTitle("constructor", "ru")).toEqual({ text: "constructor", lang: "en" });
});
