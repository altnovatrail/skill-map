// The icons of the mosaic's cells: small strokes in a 12 × 12 box, drawn in the state's ink on its
// fill, the cognitive map's own and app's cells of a module's card alike, so that a skill looks the
// same on both screens. They are not of the icon set of the module map's tiles: a cell is too small
// for its words, and its icon names its state alone. A skill not assessed has a frame and no icon.

import type { Shown } from "../core/states.js";

/** A cell's icon: its stroke, the part filled, and the stroke's width. */
export interface CellIcon {
  readonly stroke: string;
  readonly fill?: string;
  readonly width: number;
}

/** The body of a lock, under the icons of a skill locked and one ready to start. */
const LOCK = "M4 5.6h4a1 1 0 0 1 1 1v2.4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6.6a1 1 0 0 1 1-1z";

/** The icon of each state and of feedback by criteria. */
export const CELL_ICONS: Readonly<Partial<Record<Shown, CellIcon>>> = {
  mastered: { stroke: "M3 6.3l2 2 4-4.6", width: 1.6 },
  review: { stroke: "M9.6 6.2A3.6 3.6 0 1 1 8.4 3.3M8.8 1.6v2.1H6.7", width: 1.5 },
  practising: {
    stroke: "M9.6 6a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0",
    fill: "M6 2.4a3.6 3.6 0 0 1 0 7.2z",
    width: 1.4,
  },
  ready: { stroke: `${LOCK}M4.5 5.6V4.1a1.5 1.5 0 0 1 2.9-.6`, width: 1.3 },
  locked: { stroke: `${LOCK}M4.5 5.6V4.1a1.5 1.5 0 0 1 3 0v1.5`, width: 1.3 },
  "no-tasks": {
    stroke:
      "M3.25 1.75h5.5M3.25 10.25h5.5M4 1.75v1.5a2 2 0 0 0 4 0v-1.5M4 10.25v-1.5a2 2 0 0 1 4 0v1.5",
    width: 1.3,
  },
  rubric: { stroke: "M2.4 2.8h7.2v5H5.4L3.4 9.4V7.8h-1z", width: 1.3 },
};

/** The star of a skill in the goal, in a 24 × 24 box. */
export const STAR = "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z";
