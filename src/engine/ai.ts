/**
 * Computer opponents. Each level picks among the moves `legalMoves` offers:
 *
 * - Easy mostly moves at random, though it takes a capture now and then.
 * - Normal scores each move (captures, getting home, entering, safety,
 *   progress) and adds a little randomness so it isn't predictable.
 * - Hard scores every move without randomness, and also weighs how exposed
 *   all of its tokens are afterwards and whether the move earns another roll.
 */
import { SAFE_SQUARES, trackIndex } from './board.ts';
import { applyMove, blockOn, canEnter, currentColor, isOnTrack, isSafeSquare, occupants } from './rules.ts';
import type { AiLevel, Color, GameState, Move, Progress } from './types.ts';
import { FIRST_HOME_COLUMN, HOME, LAST_TRACK, TRACK_LENGTH, YARD } from './types.ts';

/**
 * Roughly how likely an opponent is to capture a token at `progress` on their
 * next turn: 1/6 for each opponent token 1 to 6 squares behind it, and a
 * smaller share for tokens 7 to 12 behind (they'd need a 6 first).
 */
export function danger(s: GameState, color: Color, progress: Progress): number {
  if (!isOnTrack(progress)) return 0;
  const index = trackIndex(color, progress);
  if (isSafeSquare(s.rules, index)) return 0;
  // A pair is safe from capture when blocks are on.
  if (s.rules.blocks !== 'none') {
    const mine = occupants(s, index).filter((o) => o.color === color).length;
    if (mine >= 2) return 0;
  }
  let threat = 0;
  for (const p of s.players) {
    if (p.color === color || s.finished.includes(p.color)) continue;
    for (const theirs of s.tokens[p.color]) {
      if (theirs === YARD) {
        // A token coming out lands on its start square.
        if (trackIndex(p.color, 0) === index && canEnter(s.rules, 6)) threat += 1 / 6;
        continue;
      }
      if (!isOnTrack(theirs)) continue;
      const gap = (index - trackIndex(p.color, theirs) + TRACK_LENGTH) % TRACK_LENGTH;
      if (gap === 0 || theirs + gap > LAST_TRACK) continue; // they turn off into their home column first
      if (gap <= 6) threat += 1 / 6;
      else if (gap <= 12 && s.rules.bonusOnSix) threat += 1 / 36;
    }
  }
  return Math.min(1, threat);
}

/** How much a token is worth keeping: the further along, the more it hurts to lose. */
function worth(progress: Progress): number {
  return 20 + Math.max(0, progress) * 0.9;
}

/** Expected loss across all of a colour's tokens on the board. */
function exposure(s: GameState, color: Color): number {
  return s.tokens[color].reduce((sum, p) => sum + danger(s, color, p) * worth(p), 0);
}

export function scoreMove(s: GameState, move: Move, level: AiLevel): number {
  const color = move.color;
  let score = 0;

  if (move.bounced) return -100 - move.from;

  for (const c of move.captures) score += 55 + Math.max(0, s.tokens[c.color][c.token]) * 0.8;
  if (move.to === HOME) score += 45;
  if (move.from === YARD) score += 32;
  if (move.from <= LAST_TRACK && move.to >= FIRST_HOME_COLUMN) score += 22;

  // Steady progress, slightly favouring the token furthest behind so they don't straggle.
  score += (move.to - Math.max(move.from, 0)) * 0.35;

  const after = applyMove(s, move);

  if (level === 'hard') {
    score += (exposure(s, color) - exposure(after, color)) * 1.2;
    // An extra roll is worth something on its own.
    if (after.phase === 'roll' && currentColor(after) === color && after.dice === null) score += 10;
  } else {
    const before = danger(s, color, move.from) * worth(move.from);
    const later = danger(after, color, move.to) * worth(move.to);
    score += before - later;
  }

  if (isOnTrack(move.to)) {
    const index = trackIndex(color, move.to);
    if (SAFE_SQUARES.has(index) && s.rules.safeSquares) score += 6;
    // A pair of tokens is safe and, with barriers on, holds opponents up.
    if (s.rules.blocks !== 'none' && blockOn(after, index) === color) score += s.rules.blocks === 'barrier' ? 10 : 7;
  }
  return score;
}

/** Picks a move for a computer player. `random` is injectable for tests. */
export function chooseMove(s: GameState, moves: Move[], level: AiLevel, random: () => number = Math.random): Move {
  if (moves.length === 0) throw new Error('no moves to choose from');
  if (moves.length === 1) return moves[0];

  if (level === 'easy') {
    const captures = moves.filter((m) => m.captures.length > 0);
    if (captures.length > 0 && random() < 0.4) return captures[0];
    const sensible = moves.filter((m) => !m.bounced);
    const pool = sensible.length > 0 ? sensible : moves;
    return pool[Math.floor(random() * pool.length)];
  }

  let best = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    const noise = level === 'normal' ? random() * 12 : 0;
    const score = scoreMove(s, m, level) + noise;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}
