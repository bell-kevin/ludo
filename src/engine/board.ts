/**
 * Board geometry: where each square sits on the classic 15 by 15 cross.
 *
 * Rows and columns run 0 to 14 from the top left. The yards are the 6 by 6
 * corners (red top left, green top right, yellow bottom right, blue bottom
 * left), the home triangles meet in the 3 by 3 centre, and the track runs
 * clockwise around the three-square-wide arms.
 */
import type { Color, Progress } from './types.ts';
import { COLORS, HOME, LAST_TRACK, TRACK_LENGTH, YARD } from './types.ts';

export interface Cell {
  row: number;
  col: number;
}

/** The 52 track squares, clockwise, starting at red's start square. */
export const TRACK: readonly Cell[] = buildTrack();

function buildTrack(): Cell[] {
  const cells: Cell[] = [];
  const run = (fromRow: number, fromCol: number, dRow: number, dCol: number, count: number) => {
    for (let i = 0; i < count; i++) cells.push({ row: fromRow + dRow * i, col: fromCol + dCol * i });
  };
  run(6, 1, 0, 1, 5); //   left arm (red's), top row, heading right
  run(5, 6, -1, 0, 6); //  top arm (green's), left column, heading up
  run(0, 7, 0, 1, 1); //   tip of the top arm
  run(0, 8, 1, 0, 6); //   top arm, right column, heading down
  run(6, 9, 0, 1, 6); //   right arm (yellow's), top row, heading right
  run(7, 14, 0, 1, 1); //  tip of the right arm
  run(8, 14, 0, -1, 6); // right arm, bottom row, heading left
  run(9, 8, 1, 0, 6); //   bottom arm (blue's), right column, heading down
  run(14, 7, 0, 1, 1); //  tip of the bottom arm
  run(14, 6, -1, 0, 6); // bottom arm, left column, heading up
  run(8, 5, 0, -1, 6); //  left arm, bottom row, heading left
  run(7, 0, 0, 1, 1); //   tip of the left arm
  run(6, 0, 0, 1, 1); //   the square before red's start
  if (cells.length !== TRACK_LENGTH) throw new Error(`track has ${cells.length} squares`);
  return cells;
}

/** Index on `TRACK` of each colour's start square. */
export const START_INDEX: Record<Color, number> = { red: 0, green: 13, yellow: 26, blue: 39 };

/** Squares that are safe when the safe-squares rule is on: the starts and the stars. */
export const START_SQUARES: readonly number[] = COLORS.map((c) => START_INDEX[c]);
export const STAR_SQUARES: readonly number[] = COLORS.map((c) => START_INDEX[c] + 8);
export const SAFE_SQUARES: ReadonlySet<number> = new Set([...START_SQUARES, ...STAR_SQUARES]);

/** Each colour's five home-column squares, from the track inwards. */
export const HOME_COLUMN: Record<Color, readonly Cell[]> = {
  red: [1, 2, 3, 4, 5].map((col) => ({ row: 7, col })),
  green: [1, 2, 3, 4, 5].map((row) => ({ row, col: 7 })),
  yellow: [13, 12, 11, 10, 9].map((col) => ({ row: 7, col })),
  blue: [13, 12, 11, 10, 9].map((row) => ({ row, col: 7 })),
};

/** Top-left corner of each colour's 6 by 6 yard. */
export const YARD_ORIGIN: Record<Color, Cell> = {
  red: { row: 0, col: 0 },
  green: { row: 0, col: 9 },
  yellow: { row: 9, col: 9 },
  blue: { row: 9, col: 0 },
};

/** The four waiting spots inside a yard, as fractional board coordinates (centres). */
export function yardSpot(color: Color, token: number): { x: number; y: number } {
  const o = YARD_ORIGIN[color];
  const dx = token % 2 === 0 ? 1.85 : 4.15;
  const dy = token < 2 ? 1.85 : 4.15;
  return { x: o.col + dx, y: o.row + dy };
}

/** Where a finished token rests, inside its colour's triangle in the centre. */
export function homeSpot(color: Color, token: number): { x: number; y: number } {
  const spread = (token - 1.5) * 0.34;
  switch (color) {
    case 'red':
      return { x: 6.55, y: 7.5 + spread };
    case 'green':
      return { x: 7.5 + spread, y: 6.55 };
    case 'yellow':
      return { x: 8.45, y: 7.5 + spread };
    case 'blue':
      return { x: 7.5 + spread, y: 8.45 };
  }
}

/** Index on `TRACK` of a token that is on the shared track. */
export function trackIndex(color: Color, progress: Progress): number {
  return (START_INDEX[color] + progress) % TRACK_LENGTH;
}

/** The board cell for a token on the track or in its home column; null in the yard or home. */
export function cellOf(color: Color, progress: Progress): Cell | null {
  if (progress === YARD || progress >= HOME) return null;
  if (progress <= LAST_TRACK) return TRACK[trackIndex(color, progress)];
  return HOME_COLUMN[color][progress - LAST_TRACK - 1];
}

/** Centre of a token's resting point in board units (one unit per square). */
export function pointOf(color: Color, token: number, progress: Progress): { x: number; y: number } {
  if (progress === YARD) return yardSpot(color, token);
  if (progress >= HOME) return homeSpot(color, token);
  const cell = cellOf(color, progress)!;
  return { x: cell.col + 0.5, y: cell.row + 0.5 };
}
