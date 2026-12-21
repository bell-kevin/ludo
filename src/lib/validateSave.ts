import { legalMoves } from '../engine/rules.ts';
import { COLORS, DEFAULT_RULES, HOME, YARD } from '../engine/types.ts';
import type { GameState, Rules } from '../engine/types.ts';
import type { Seat, Setup } from '../hooks/useGame.ts';

function validRules(r: Rules): boolean {
  return !!r && ['six', 'one-or-six'].includes(r.enterOn) && ['none', 'barrier', 'bounce'].includes(r.blocks)
    && (Object.keys(DEFAULT_RULES) as (keyof Rules)[]).every((key) => typeof r[key] === typeof DEFAULT_RULES[key]);
}

function validSeat(s: Seat): boolean {
  return !!s && COLORS.includes(s.color) && typeof s.name === 'string' && ['human', 'ai', 'off'].includes(s.kind)
    && ['easy', 'normal', 'hard'].includes(s.level);
}

export function validSetup(s: Setup): boolean {
  return !!s && Array.isArray(s.seats) && s.seats.length === COLORS.length && s.seats.every(validSeat)
    && new Set(s.seats.map((seat) => seat.color)).size === COLORS.length
    && ['first', 'roll'].includes(s.start) && validRules(s.rules);
}

// JSON may parse successfully even when a partial save cannot be resumed.
export function canResume(g: GameState, setup: Setup): boolean {
  if (!g || !validSetup(setup) || !validRules(g.rules) || !Array.isArray(g.players)) return false;
  const active = setup.seats.filter((s) => s.kind !== 'off');
  if (g.players.length < 2 || g.players.length !== active.length ||
      !Number.isInteger(g.current) || !g.players[g.current] ||
      !g.players.every((p) => validSeat(p) && active.some((s) => s.color === p.color && s.kind === p.kind)) ||
      new Set(g.players.map((p) => p.color)).size !== active.length) return false;
  if (!Array.isArray(g.finished) || !g.finished.every((c) => COLORS.includes(c)) ||
      g.finished.includes(g.players[g.current].color) ||
      ![g.turn, g.sixesInRow, g.triesUsed].every(Number.isInteger)) return false;
  for (const color of COLORS) {
    const pieces = g.tokens?.[color];
    if (!Number.isInteger(g.captures?.[color]) || !Array.isArray(pieces) || pieces.length !== 4 ||
        !pieces.every((v) => Number.isInteger(v) && v >= YARD && v <= HOME)) return false;
  }
  if (g.phase === 'roll') return g.dice === null;
  return g.phase === 'move' && g.dice !== null && Number.isInteger(g.dice) &&
    g.dice >= 1 && g.dice <= 6 && legalMoves(g, g.dice).length > 0;
}
