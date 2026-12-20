/**
 * Types shared by the Ludo rules engine, the AI and the interface.
 *
 * The engine is plain TypeScript with no browser or React dependencies, so it
 * runs the same in the game and in the Node test runner.
 */

/** The four colours, listed in clockwise seating order around the board. */
export type Color = 'red' | 'green' | 'yellow' | 'blue';

export const COLORS: readonly Color[] = ['red', 'green', 'yellow', 'blue'];

/**
 * Where a token is, counted from its owner's point of view:
 *
 * - `YARD` (-1): waiting in the yard (the coloured base in the corner).
 * - 0 to 50: on the shared track, 0 being the owner's start square.
 * - 51 to 55: in the owner's home column, where opponents can never go.
 * - `HOME` (56): finished, in the centre triangle.
 */
export type Progress = number;

export const YARD = -1;
export const LAST_TRACK = 50;
export const FIRST_HOME_COLUMN = 51;
export const HOME = 56;
/** Squares on the shared loop. */
export const TRACK_LENGTH = 52;

export type AiLevel = 'easy' | 'normal' | 'hard';

export interface Player {
  color: Color;
  name: string;
  kind: 'human' | 'ai';
  level: AiLevel;
}

/** How two or more tokens of one colour on the same track square behave. */
export type BlockRule =
  /** No special effect: they can be captured like any other tokens. */
  | 'none'
  /** A wall: opponents can't land on it or move past it, and it can't be captured. */
  | 'barrier'
  /** An opponent that lands on it is sent back to its own yard instead. */
  | 'bounce';

export interface Rules {
  /** Rolls that bring a token out of the yard: only a 6, or a 1 or a 6. */
  enterOn: 'six' | 'one-or-six';
  /** Rolling a 6 earns another roll. */
  bonusOnSix: boolean;
  /** A third 6 in a row is cancelled and the turn passes. */
  threeSixesForfeit: boolean;
  /** Capturing an opponent's token earns another roll. */
  bonusOnCapture: boolean;
  /** Bringing a token home earns another roll. */
  bonusOnHome: boolean;
  /** The start squares and the starred squares are safe from capture. */
  safeSquares: boolean;
  /** What a pair of same-coloured tokens on one square does. */
  blocks: BlockRule;
  /** With no tokens out on the board, you get three tries to roll your way out. */
  threeTriesToEnter: boolean;
  /** Keep playing after the first winner until the places are settled. */
  playToTheEnd: boolean;
}

export const DEFAULT_RULES: Rules = {
  enterOn: 'six',
  bonusOnSix: true,
  threeSixesForfeit: true,
  bonusOnCapture: true,
  bonusOnHome: true,
  safeSquares: true,
  blocks: 'barrier',
  threeTriesToEnter: false,
  playToTheEnd: true,
};

/** One way to use the current roll. */
export interface Move {
  color: Color;
  /** Index (0 to 3) of the token that moves. */
  token: number;
  from: Progress;
  to: Progress;
  /** Opponent tokens sent back to their yard by this move. */
  captures: { color: Color; token: number }[];
  /** The moving token lands on a block and goes back to its own yard (bounce rule). */
  bounced: boolean;
}

export type GameEvent =
  | { type: 'start'; color: Color }
  | { type: 'roll'; color: Color; value: number }
  | { type: 'no-move'; color: Color; value: number }
  | { type: 'three-sixes'; color: Color }
  | { type: 'move'; move: Move }
  | { type: 'capture'; color: Color; victim: Color; count: number }
  | { type: 'bounced'; color: Color; by: Color }
  | { type: 'home'; color: Color; token: number }
  | { type: 'bonus'; color: Color; reason: 'six' | 'capture' | 'home' }
  | { type: 'retry'; color: Color; triesLeft: number }
  | { type: 'finished'; color: Color; place: number }
  | { type: 'game-over'; ranking: Color[] };

export type Phase = 'roll' | 'move' | 'over';

export interface GameState {
  /** The seated players, in turn order. */
  players: Player[];
  rules: Rules;
  /** Each colour's four token positions; colours not in play stay in the yard. */
  tokens: Record<Color, Progress[]>;
  /** Index into `players` of whoever's turn it is. */
  current: number;
  phase: Phase;
  /** The roll waiting to be used, while `phase` is `'move'`. */
  dice: number | null;
  /** 6s rolled in a row so far this turn. */
  sixesInRow: number;
  /** Rolls already used this turn under the three-tries rule. */
  triesUsed: number;
  /** Colours that have brought all four tokens home, in the order they did. */
  finished: Color[];
  /** How many tokens each colour has captured, for the end-of-game summary. */
  captures: Record<Color, number>;
  /** What happened on the last action, oldest first. */
  events: GameEvent[];
  /** Increases on every state change; handy for animations and saving. */
  turn: number;
}
