// The words of the map: the package's own table, in each language of the interface, English and
// Russian. The table is data alone. A phrase with
// something in it is a template with named places, {tier} or {skills}, which the tree fills with
// text or with nodes of their own language, so that a language orders it as it needs: no phrase is
// glued from pieces. A phrase with a number has a form for each category of CLDR the language
// uses, and `other` always. No phrase tells the learner's gender. The language is the element's own
// attribute `lang`, found in the table by languageOf of the core, and English otherwise.

import { languageOf } from "../core/attributes.js";
import type { GoalAction, Practice } from "../core/skill-window.js";
import type { Holding, MapState, Reason } from "../core/states.js";

/** A phrase with a number in {count}: a form for each plural category of CLDR, and `other`. */
export type Plural = { readonly other: string } & Partial<
  Readonly<Record<Exclude<Intl.LDMLPluralRule, "other">, string>>
>;

/** The words of one language. */
export interface Words {
  /** The language's tag, the lang of the map's own words. */
  readonly lang: string;
  /** The heading of a tier's band without a name, with {tier}: "Tier 3". */
  readonly tier: string;
  /** The heading of a tier's band with a name, with {tier} and {name}: "Tier 2 · Sharing". */
  readonly tierNamed: string;
  /** The heading of the band of anchor skills. */
  readonly anchors: string;
  /** Between the parts of a tile's accessible name: "Quarters, Locked". */
  readonly separator: string;
  readonly states: Readonly<Record<MapState, string>>;
  /** The marks of a skill of rubric or none. */
  readonly marks: Readonly<Record<"rubric" | "none", string>>;
  readonly holdings: Readonly<Record<Holding, string>>;
  readonly reasons: Readonly<Record<Reason, string>>;
  /** The name of the legend: each value a tile shows, with how many show it. */
  readonly legend: string;
  /** How many of a tier's skills are mastered, with {mastered} and {count}. */
  readonly tierProgress: string;
  /** How many skills a tier has, in {count}, when none of them has a state. */
  readonly tierCount: Plural;
  /** The button that closes the chosen skill's card. */
  readonly close: string;
  /** The parts of the card. */
  readonly buildsOn: string;
  readonly opens: string;
  readonly teaches: string;
  readonly neededBy: string;
  /** An anchor skill's holding with its reason, with {holding} and {reason}. */
  readonly holdingReason: string;
  /** An anchor skill a skill teaches, with {skill} and {holding}. */
  readonly taught: string;
  /** The button that chooses the skill for a lesson. */
  readonly practise: string;
  /** What a locked skill waits for, with {skills}: its prerequisites' titles as a list. */
  readonly waitsFor: string;
  /**
   * Why a skill has no task for the learner, under the legend and in the card in place of
   * «Practise»: the deployment admits no tutor for the profile, which reads the skill's tasks.
   */
  readonly noTasks: string;
  /** The adult's details: the number of answers, in {count}. */
  readonly evidence: Plural;
  /** The day of the last answer, with {date}. */
  readonly lastPractised: string;
  /** The mastery band, with {band}: its title from the manifest. */
  readonly band: string;
  /** The day of the next review, with {date}. */
  readonly reviewOn: string;
  readonly reviewDue: string;
  /** The words of the mosaic of areas. */
  readonly mosaic: MosaicWords;
}

/** The words of the mosaic of areas, <novatrail-skill-mosaic>. */
export interface MosaicWords {
  /** How many of an area's skills with a verdict are mastered, with {mastered} and {count}. */
  readonly mastered: string;
  /** How many of its skills have feedback by criteria, in {count}. */
  readonly byCriteria: string;
  /** Between the parts of an area's count. */
  readonly between: string;
  /** The skills an area gained over the month, in {count}. */
  readonly gain: string;
  /** The number of an area's item in the goal, with {item}: the name of its number. */
  readonly goalArea: string;
  /** In a cell's name, the number of its item in the goal, with {item}. */
  readonly goalSkill: string;
  /** In a cell's name: it teaches an anchor skill, by which modules meet. */
  readonly anchor: string;
  /** In a cell's name: it is on the path to the goal's skills. */
  readonly onPath: string;
  /** In a cell's name: it is on the path to the selected skill, with {skill}. */
  readonly neededFor: string;
  /** The words of a skill's window. */
  readonly window: WindowWords;
}

/** The words of a skill's window in the mosaic. */
export interface WindowWords {
  /** Over its title: the area and the module, with {area} and {module}. */
  readonly where: string;
  /** What a skill that teaches an anchor skill is. */
  readonly anchorNote: string;
  /** Over the skills of the other modules that teach the same anchor skill. */
  readonly alsoTaught: string;
  /** Its area is an item of the goal, with {item} and {area}. */
  readonly areaNote: string;
  /** A skill not assessed: why no path leads to its mastery. */
  readonly notAssessed: string;
  /** Over the path, with the number of its steps in {count}. */
  readonly firstMaster: Plural;
  /** Where it builds on nothing. */
  readonly startHere: string;
  /** Where it opens nothing. */
  readonly top: string;
  /** In a link's name: an anchor skill no skill of the map teaches. */
  readonly anchor: string;
  /** The button to practise, by the skill's state. */
  readonly practice: Readonly<Record<Practice, string>>;
  /** The goal's button, by what it asks for. */
  readonly goal: Readonly<Record<GoalAction, string>>;
  /** The name of the goal's button behind the PIN, with {action}. */
  readonly behindPin: string;
}

/** The words in English, the code's own language: those of any language the table has not. */
const EN: Words = {
  lang: "en",
  tier: "Tier {tier}",
  tierNamed: "Tier {tier} · {name}",
  anchors: "Skills from other modules",
  separator: ", ",
  states: {
    review: "Time to review",
    mastered: "Mastered",
    practising: "In progress",
    ready: "Ready to start",
    locked: "Locked",
    "no-tasks": "Needs the tutor",
  },
  marks: { rubric: "Feedback by criteria", none: "Not assessed" },
  holdings: { held: "Held", "not-held": "Not held", unknown: "Unknown" },
  reasons: {
    "not-mastered": "a skill that teaches it is not mastered yet",
    "no-evidence": "no skill that teaches it has answers yet",
    "nobody-teaches": "no module teaches it",
    "only-unassessable": "only skills without a verdict teach it",
  },
  legend: "What the marks mean",
  tierProgress: "{mastered} of {count} mastered",
  tierCount: { one: "{count} skill", other: "{count} skills" },
  close: "Close",
  buildsOn: "Builds on",
  opens: "Opens",
  teaches: "Teaches",
  neededBy: "Needed by",
  holdingReason: "{holding} — {reason}",
  taught: "{skill} — {holding}",
  practise: "Practise",
  waitsFor: "Waits for: {skills}",
  noTasks: "Its tasks need the tutor, not open for this profile yet",
  evidence: { one: "{count} answer", other: "{count} answers" },
  lastPractised: "Last practised {date}",
  band: "Mastery band: {band}",
  reviewOn: "Review on {date}",
  reviewDue: "Time to review",
  mosaic: {
    mastered: "{mastered} of {count} mastered",
    byCriteria: "{count} by criteria",
    between: " · ",
    gain: "+{count} this month",
    goalArea: "Goal {item}",
    goalSkill: "goal {item}",
    anchor: "an anchor skill",
    onPath: "on the path to the goal",
    neededFor: "needed for “{skill}”",
    window: {
      where: "{area} · {module}",
      anchorNote: "An anchor skill: several subjects teach it. Mastered in one, it counts in all.",
      alsoTaught: "Taught in other modules too",
      areaNote: "Part of goal {item}: the area “{area}”.",
      notAssessed: "Not assessed: its tasks give no verdict, so nothing counts it mastered.",
      firstMaster: { one: "First master — {count} skill", other: "First master — {count} skills" },
      startHere: "Nothing — a place to start",
      top: "The top of its area",
      anchor: "an anchor skill no module here teaches",
      practice: {
        practise: "Practise",
        more: "Practise more",
        review: "Review",
        write: "Write",
        locked: "Locked for now",
      },
      goal: {
        add: "Make it the goal",
        remove: "Remove from the goal",
        change: "The goal is full — change",
      },
      behindPin: "{action}, behind the PIN",
    },
  },
};

const RU: Words = {
  lang: "ru",
  tier: "Ярус {tier}",
  tierNamed: "Ярус {tier} · {name}",
  anchors: "Навыки других модулей",
  separator: ", ",
  states: {
    review: "Пора повторить",
    mastered: "Освоено",
    practising: "В работе",
    ready: "Можно начинать",
    locked: "Ещё закрыт",
    "no-tasks": "Нужен наставник",
  },
  marks: { rubric: "Отзыв по критериям", none: "Без оценки" },
  holdings: { held: "Владеет", "not-held": "Не владеет", unknown: "Неизвестно" },
  reasons: {
    "not-mastered": "не освоен навык, который ему учит",
    "no-evidence": "у навыков, которые ему учат, ещё нет ответов",
    "nobody-teaches": "ему не учит ни один модуль",
    "only-unassessable": "ему учат только навыки без вердикта",
  },
  legend: "Что значат отметки",
  tierProgress: "Освоено {mastered} из {count}",
  tierCount: {
    one: "{count} навык",
    few: "{count} навыка",
    many: "{count} навыков",
    other: "{count} навыка",
  },
  close: "Закрыть",
  buildsOn: "Опирается на",
  opens: "Открывает",
  teaches: "Учит",
  neededBy: "Нужен для",
  holdingReason: "{holding} — {reason}",
  taught: "{skill} — {holding}",
  practise: "Заниматься",
  waitsFor: "Ждёт: {skills}",
  noTasks: "Задачи этого навыка читает наставник — для этого профиля он пока недоступен",
  evidence: {
    one: "{count} ответ",
    few: "{count} ответа",
    many: "{count} ответов",
    other: "{count} ответа",
  },
  lastPractised: "Последнее занятие: {date}",
  band: "Полоса освоения: {band}",
  reviewOn: "Повторить {date}",
  reviewDue: "Пора повторить",
  mosaic: {
    mastered: "Освоено {mastered} из {count}",
    byCriteria: "{count} по критериям",
    between: " · ",
    gain: "+{count} за месяц",
    goalArea: "Цель {item}",
    goalSkill: "цель {item}",
    anchor: "навык-опора",
    onPath: "на пути к цели",
    neededFor: "нужен для «{skill}»",
    window: {
      where: "{area} · {module}",
      anchorNote:
        "Навык-опора: ему учат несколько предметов. Освоенный в одном, он засчитывается во всех.",
      alsoTaught: "Ему учат и другие модули",
      areaNote: "Часть цели {item}: область «{area}».",
      notAssessed: "Без оценки: задачи этого навыка не дают вердикта, и освоенным его не считают.",
      firstMaster: {
        one: "Сначала освоить — {count} навык",
        few: "Сначала освоить — {count} навыка",
        many: "Сначала освоить — {count} навыков",
        other: "Сначала освоить — {count} навыка",
      },
      startHere: "Ничего — с него можно начать",
      top: "Вершина своей области",
      anchor: "навык-опора, которому здесь не учит ни один модуль",
      practice: {
        practise: "Заниматься",
        more: "Ещё позаниматься",
        review: "Повторить",
        write: "Написать",
        locked: "Пока закрыт",
      },
      goal: {
        add: "Сделать целью",
        remove: "Убрать из цели",
        change: "Цель заполнена — изменить",
      },
      behindPin: "{action} — под PIN-кодом",
    },
  },
};

/**
 * The words by language, each a language tag in lower case. A map, not an object: a tag such as
 * "constructor" finds nothing of an object's prototype in it.
 */
export const WORDS: ReadonlyMap<string, Words> = new Map([
  ["en", EN],
  ["ru", RU],
]);

const LANGUAGES: ReadonlySet<string> = new Set(WORDS.keys());

/** The words of the language an attribute `lang` names, and English when the table has none. */
export function wordsFor(attribute: string | null): Words {
  const lang = languageOf(attribute, LANGUAGES);
  return (lang === null ? undefined : WORDS.get(lang)) ?? EN;
}

/** How a language writes lists, numbers and days, made once for each language. */
export interface Formats {
  readonly list: Intl.ListFormat;
  readonly plural: Intl.PluralRules;
  readonly number: Intl.NumberFormat;
  readonly date: Intl.DateTimeFormat;
}

const FORMATS = new Map<string, Formats>();

/** The formats of the language of a table of words. */
export function formatsOf(words: Words): Formats {
  let formats = FORMATS.get(words.lang);
  if (formats === undefined) {
    formats = {
      list: new Intl.ListFormat(words.lang, { type: "conjunction" }),
      plural: new Intl.PluralRules(words.lang),
      number: new Intl.NumberFormat(words.lang),
      date: new Intl.DateTimeFormat(words.lang, { dateStyle: "medium" }),
    };
    FORMATS.set(words.lang, formats);
  }
  return formats;
}

/** The form of a phrase with a number that the language's plural rules choose for it. */
export function formOf(phrase: Plural, count: number, formats: Formats): string {
  const category = formats.plural.select(count);
  return category === "other" ? phrase.other : (phrase[category] ?? phrase.other);
}
