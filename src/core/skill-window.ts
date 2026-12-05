// The window of a skill of the mosaic, what a tap on its cell opens: where the skill stands, the
// anchor skills it teaches with the skills of the other modules that teach them, the path to it or
// what it builds on, what it opens, and the practice by its state. The practice is the consumer's:
// the window only says which button there is.

import { byDepth, type Mosaic, type MosaicCell, pathTo } from "./mosaic.js";

/**
 * The button to practise, by the skill's state: "Practise", "Practise more" once mastered,
 * "Review" when due, "Write" by criteria, and "Locked for now", a button that does nothing.
 */
export type Practice = "practise" | "more" | "review" | "write" | "locked";

/** An anchor skill the window names, with the cells of the map that teach it. */
export interface WindowAnchor {
  /** Its ID, "core.multiplication-table". */
  readonly id: string;
  /**
   * The full IDs of the cells that teach it, by depth: the window's own skill left out, and for an
   * anchor skill it teaches, the skills of its own module too.
   */
  readonly taughtBy: readonly string[];
}

/** What a skill's window shows. */
export interface SkillWindow {
  /** The skill's cell. */
  readonly cell: MosaicCell;
  /** The anchor skills it teaches, each with the cells of the other modules that teach it. */
  readonly teaches: readonly WindowAnchor[];
  /**
   * "First master": the cells on its path, before it, by depth; empty when nothing is in the way
   * and for a skill not assessed, which nothing masters.
   */
  readonly path: readonly string[];
  /** "Builds on": its prerequisites among its module's cells, by depth. */
  readonly buildsOn: readonly string[];
  /** Its prerequisites that are anchor skills, each with the cells that teach it. */
  readonly anchorsBefore: readonly WindowAnchor[];
  /**
   * "Opens": the cells that have it as a prerequisite, and those of any module that build on an
   * anchor skill it teaches, by depth.
   */
  readonly opens: readonly string[];
  /** The button to practise, or null for a skill with no tasks for the learner. */
  readonly practice: Practice | null;
}

/** The button to practise a skill, or null when it has no tasks for the learner. */
export function practiceOf(cell: MosaicCell): Practice | null {
  if (cell.noTasks) return null;
  switch (cell.shown) {
    case "review":
      return "review";
    case "rubric":
      return "write";
    case "locked":
      return "locked";
    case "mastered":
      return "more";
    default:
      return "practise";
  }
}

/** The window of the skill of a cell, or null for a skill that is no cell. */
export function skillWindow(mosaic: Pick<Mosaic, "cells">, skill: string): SkillWindow | null {
  const cell = mosaic.cells.get(skill);
  if (cell === undefined) return null;
  const cells = [...mosaic.cells.values()];
  const sorted = (list: Iterable<MosaicCell>) =>
    [...new Set(list)].sort(byDepth).map((other) => other.skill);
  const teaching = (anchor: string, othersOnly: boolean): WindowAnchor => ({
    id: anchor,
    taughtBy: sorted(
      cells.filter(
        (other) =>
          other !== cell &&
          (!othersOnly || other.module !== cell.module) &&
          other.teaches.includes(anchor),
      ),
    ),
  });

  return {
    cell,
    teaches: cell.teaches.map((anchor) => teaching(anchor, true)),
    path: cell.shown === "none" ? [] : pathTo(mosaic, skill).filter((other) => other !== skill),
    buildsOn: sorted(
      cell.prerequisites.flatMap((other) => {
        const found = mosaic.cells.get(other);
        return found === undefined ? [] : [found];
      }),
    ),
    anchorsBefore: cell.anchorPrerequisites.map((anchor) => teaching(anchor, false)),
    opens: sorted(
      cells.filter(
        (other) =>
          other !== cell &&
          (other.prerequisites.includes(skill) ||
            other.anchorPrerequisites.some((anchor) => cell.teaches.includes(anchor))),
      ),
    ),
    practice: practiceOf(cell),
  };
}

/** Where the window hangs, in CSS px of the viewport: the box of what it is placed by. */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** What the window's place is worked out from. */
export interface Placing {
  /** The viewport's width and height. */
  readonly view: { readonly width: number; readonly height: number };
  /** The box of the grid of areas. */
  readonly areas: Box;
  /** The box of the card of the skill's area. */
  readonly card: Box;
  /** The window's own width and height. */
  readonly width: number;
  readonly height: number;
  /** Whether the areas stand in two columns. */
  readonly twoColumns: boolean;
  /** Whether the card is in the last row of the grid. */
  readonly lastRow: boolean;
}

/** The width below which the window is a sheet from the bottom, CSS px: app's pop-overs' too. */
export const SHEET_BELOW = 600;

/** The least room between the window and the viewport's edge, CSS px. */
const MARGIN = 8;

/**
 * The window's top left corner, or null below SHEET_BELOW, where it is a sheet. In two columns it
 * covers the other column, at its outer edge, its top at the card's top, or on the last row its
 * bottom at the card's bottom; in one column it hangs under the card at its right edge, or over
 * the card of the last row. Either way it is kept inside the viewport.
 */
export function placeWindow(placing: Placing): { left: number; top: number } | null {
  const { view, areas, card, width, height, twoColumns, lastRow } = placing;
  if (view.width < SHEET_BELOW) return null;
  let left: number;
  let top: number;
  if (twoColumns) {
    const leftColumn = card.left - areas.left < (areas.right - areas.left) / 2;
    left = leftColumn ? areas.right - width : areas.left;
    top = lastRow ? card.bottom - height : card.top;
  } else {
    left = card.right - width;
    top = lastRow ? card.top - MARGIN - height : card.bottom + MARGIN;
  }
  const within = (at: number, size: number, room: number) =>
    Math.max(MARGIN, Math.min(at, room - size - MARGIN));
  return { left: within(left, width, view.width), top: within(top, height, view.height) };
}
