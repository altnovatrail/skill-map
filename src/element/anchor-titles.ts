// The titles of the anchor skills: the dictionary of the shared taxonomy that spec's package
// carries, the title of each anchor skill in each language of the interface. The package enters
// through spec's release-verify-npm, as the closed list of areas does.

import TITLES_FILE from "@altnovatrail/spec/format/anchor-titles.json" with { type: "json" };
import type { AnchorTitles } from "@altnovatrail/spec/formatv0";

/** Each anchor skill's titles by its ID, each by a language's tag. */
const TITLES = (TITLES_FILE as AnchorTitles).anchors as Readonly<
  Record<string, { readonly title: Readonly<Record<string, string>> }>
>;

/** A title, and the language it is in, which its node takes as its own `lang`. */
export interface AnchorTitle {
  readonly text: string;
  readonly lang: string;
}

/**
 * The title of an anchor skill in the language of the map's words: in that language where the
 * dictionary has it, else in English. An ID the dictionary does not know is shown as it is, in
 * English, as the taxonomy writes its IDs.
 */
export function anchorTitle(id: string, lang: string): AnchorTitle {
  const titles = Object.hasOwn(TITLES, id) ? TITLES[id]?.title : undefined;
  const own = titles !== undefined && Object.hasOwn(titles, lang) ? titles[lang] : undefined;
  if (own !== undefined) return { text: own, lang };
  return { text: titles?.en ?? id, lang: "en" };
}
