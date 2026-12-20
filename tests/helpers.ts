import { createGame } from '../src/engine/rules.ts';
import type { Color, GameState, Player, Rules } from '../src/engine/types.ts';
import { DEFAULT_RULES } from '../src/engine/types.ts';

export const human = (color: Color): Player => ({ color, name: color, kind: 'human', level: 'normal' });

/** A game with the given colours seated, whose turn it is set to `turn`. */
export function game(colors: Color[], rules: Partial<Rules> = {}, turn: Color = colors[0]): GameState {
  const s = createGame(colors.map(human), { ...DEFAULT_RULES, ...rules });
  s.current = s.players.findIndex((p) => p.color === turn);
  return s;
}

/** Puts tokens at chosen positions (missing ones stay where they are). */
export function place(s: GameState, color: Color, positions: number[]): GameState {
  positions.forEach((p, i) => (s.tokens[color][i] = p));
  return s;
}
