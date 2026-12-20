/**
 * The Ludo rules engine. Every function is pure: it takes a game state and
 * returns a new one, so the interface, the AI and the tests share one source
 * of truth for what is legal.
 *
 * A turn goes: `roll` (phase 'roll' to 'move'), then `applyMove` (back to
 * 'roll' for the same player on a bonus, or for the next player).
 */
import { SAFE_SQUARES, START_INDEX, trackIndex } from './board.ts';
import type { Color, GameEvent, GameState, Move, Player, Progress, Rules } from './types.ts';
import { COLORS, DEFAULT_RULES, HOME, LAST_TRACK, YARD } from './types.ts';

/** Sorts players into clockwise seating order and starts a new game. */
export function createGame(players: Player[], rules: Rules = DEFAULT_RULES, first = 0): GameState {
  if (players.length < 2 || players.length > 4) throw new Error('Ludo needs 2 to 4 players');
  const colors = new Set(players.map((p) => p.color));
  if (colors.size !== players.length) throw new Error('each player needs a different colour');
  const seated = [...players].sort((a, b) => COLORS.indexOf(a.color) - COLORS.indexOf(b.color));
  const current = Math.max(0, Math.min(first, seated.length - 1));
  return {
    players: seated,
    rules: { ...rules },
    tokens: { red: [YARD, YARD, YARD, YARD], green: [YARD, YARD, YARD, YARD], yellow: [YARD, YARD, YARD, YARD], blue: [YARD, YARD, YARD, YARD] },
    current,
    phase: 'roll',
    dice: null,
    sixesInRow: 0,
    triesUsed: 0,
    finished: [],
    captures: { red: 0, green: 0, yellow: 0, blue: 0 },
    events: [{ type: 'start', color: seated[current].color }],
    turn: 0,
  };
}

/** A copy that can be changed without touching the original. */
export function cloneState(s: GameState): GameState {
  return {
    ...s,
    players: s.players,
    rules: s.rules,
    tokens: { red: [...s.tokens.red], green: [...s.tokens.green], yellow: [...s.tokens.yellow], blue: [...s.tokens.blue] },
    finished: [...s.finished],
    captures: { ...s.captures },
    events: [],
  };
}

export function currentColor(s: GameState): Color {
  return s.players[s.current].color;
}

export function canEnter(rules: Rules, value: number): boolean {
  return value === 6 || (rules.enterOn === 'one-or-six' && value === 1);
}

export function isOnTrack(p: Progress): boolean {
  return p >= 0 && p <= LAST_TRACK;
}

/** Is this track square one where nobody can be captured? */
export function isSafeSquare(rules: Rules, index: number): boolean {
  return rules.safeSquares && SAFE_SQUARES.has(index);
}

/** Every token sitting on a given track square. */
export function occupants(s: GameState, index: number): { color: Color; token: number }[] {
  const found: { color: Color; token: number }[] = [];
  for (const p of s.players) {
    s.tokens[p.color].forEach((progress, token) => {
      if (isOnTrack(progress) && trackIndex(p.color, progress) === index) found.push({ color: p.color, token });
    });
  }
  return found;
}

/** The colour of the block on a track square (two or more of one colour), if any, other than `except`. */
export function blockOn(s: GameState, index: number, except?: Color): Color | null {
  const counts = new Map<Color, number>();
  for (const o of occupants(s, index)) {
    if (o.color === except) continue;
    counts.set(o.color, (counts.get(o.color) ?? 0) + 1);
  }
  for (const [color, n] of counts) if (n >= 2) return color;
  return null;
}

/** The squares a token steps through, in order, for a move (for animation). */
export function pathOf(move: Pick<Move, 'from' | 'to'>): Progress[] {
  if (move.from === YARD) return [0];
  const steps: Progress[] = [];
  for (let p = move.from + 1; p <= move.to; p++) steps.push(p);
  return steps;
}

/**
 * Every legal way to use `value` for the player whose turn it is. Tokens that
 * share a square would make identical moves, so only the first is listed.
 */
export function legalMoves(s: GameState, value: number): Move[] {
  if (s.phase === 'over') return [];
  const color = currentColor(s);
  const { rules } = s;
  const moves: Move[] = [];
  const seen = new Set<Progress>();

  s.tokens[color].forEach((from, token) => {
    if (from >= HOME || seen.has(from)) return;
    let to: Progress;
    if (from === YARD) {
      if (!canEnter(rules, value)) return;
      to = 0;
    } else {
      to = from + value;
      if (to > HOME) return; // an exact roll is needed to finish
    }

    // Barriers can't be passed or landed on.
    if (rules.blocks === 'barrier') {
      const first = from === YARD ? 0 : from + 1;
      for (let p = first; p <= Math.min(to, LAST_TRACK); p++) {
        if (blockOn(s, trackIndex(color, p), color)) return;
      }
    }

    let captures: Move['captures'] = [];
    let bounced = false;
    if (isOnTrack(to)) {
      const index = trackIndex(color, to);
      if (!isSafeSquare(rules, index)) {
        const block = rules.blocks === 'none' ? null : blockOn(s, index, color);
        if (block) {
          // A token entering onto a block would only go straight back: not a real move.
          if (from === YARD) return;
          bounced = true;
        } else {
          captures = occupants(s, index).filter((o) => o.color !== color);
        }
      }
      // On a safe square everyone can share, so nothing is captured or bounced.
    }

    seen.add(from);
    moves.push({ color, token, from, to, captures, bounced });
  });
  return moves;
}

/** Tokens out on the board (track or home column) for a colour. */
export function tokensInPlay(s: GameState, color: Color): number {
  return s.tokens[color].filter((p) => p >= 0 && p < HOME).length;
}

function passTurn(s: GameState): void {
  s.sixesInRow = 0;
  s.triesUsed = 0;
  s.dice = null;
  if (s.phase === 'over') return;
  s.phase = 'roll';
  for (let i = 1; i <= s.players.length; i++) {
    const next = (s.current + i) % s.players.length;
    if (!s.finished.includes(s.players[next].color)) {
      s.current = next;
      return;
    }
  }
}

/** Rolls the die for the player whose turn it is. */
export function roll(state: GameState, value: number): GameState {
  if (state.phase !== 'roll') throw new Error('not the time to roll');
  if (!Number.isInteger(value) || value < 1 || value > 6) throw new Error(`bad die value ${value}`);
  const s = cloneState(state);
  s.turn++;
  const color = currentColor(s);
  const events: GameEvent[] = [{ type: 'roll', color, value }];
  s.sixesInRow = value === 6 ? s.sixesInRow + 1 : 0;

  if (s.rules.threeSixesForfeit && s.sixesInRow >= 3) {
    events.push({ type: 'three-sixes', color });
    passTurn(s);
    s.events = events;
    return s;
  }

  const moves = legalMoves(s, value);
  if (moves.length > 0) {
    s.phase = 'move';
    s.dice = value;
    s.events = events;
    return s;
  }

  events.push({ type: 'no-move', color, value });
  if (s.rules.threeTriesToEnter && tokensInPlay(s, color) === 0 && s.triesUsed < 2) {
    s.triesUsed++;
    events.push({ type: 'retry', color, triesLeft: 3 - s.triesUsed });
  } else if (value === 6 && s.rules.bonusOnSix) {
    events.push({ type: 'bonus', color, reason: 'six' });
  } else {
    passTurn(s);
  }
  s.dice = null;
  s.events = events;
  return s;
}

/** Plays one of the moves `legalMoves` offered for the current roll. */
export function applyMove(state: GameState, chosen: Pick<Move, 'token'>): GameState {
  if (state.phase !== 'move' || state.dice === null) throw new Error('not the time to move');
  const value = state.dice;
  const color = currentColor(state);
  const from = state.tokens[color][chosen.token];
  const move = legalMoves(state, value).find((m) => m.from === from);
  if (!move) throw new Error(`token ${chosen.token} has no legal move with a ${value}`);

  const s = cloneState(state);
  s.turn++;
  const events: GameEvent[] = [{ type: 'move', move: { ...move, token: chosen.token } }];

  if (move.bounced) {
    s.tokens[color][chosen.token] = YARD;
    events.push({ type: 'bounced', color, by: blockOn(state, trackIndex(color, move.to), color)! });
  } else {
    s.tokens[color][chosen.token] = move.to;
  }

  const victims = new Map<Color, number>();
  for (const c of move.captures) {
    s.tokens[c.color][c.token] = YARD;
    victims.set(c.color, (victims.get(c.color) ?? 0) + 1);
  }
  for (const [victim, count] of victims) {
    s.captures[color] += count;
    events.push({ type: 'capture', color, victim, count });
  }

  const reachedHome = move.to === HOME;
  if (reachedHome) events.push({ type: 'home', color, token: chosen.token });

  let doneNow = false;
  if (s.tokens[color].every((p) => p === HOME)) {
    s.finished.push(color);
    doneNow = true;
    events.push({ type: 'finished', color, place: s.finished.length });
  }

  const remaining = s.players.filter((p) => !s.finished.includes(p.color));
  if (doneNow && (!s.rules.playToTheEnd || remaining.length <= 1)) {
    if (remaining.length === 1) s.finished.push(remaining[0].color);
    s.phase = 'over';
    s.dice = null;
    // Anyone still racing is placed by tokens home, then by how far along they are.
    const score = new Map(standings(s).map((x) => [x.color, x.home * 1000 + x.progress]));
    const rest = remaining
      .map((p) => p.color)
      .filter((c) => !s.finished.includes(c))
      .sort((a, b) => score.get(b)! - score.get(a)!);
    const ranking = [...s.finished, ...rest];
    events.push({ type: 'game-over', ranking });
    s.events = events;
    return s;
  }

  let bonus: 'six' | 'capture' | 'home' | null = null;
  if (!doneNow) {
    if (move.captures.length > 0 && s.rules.bonusOnCapture) bonus = 'capture';
    else if (reachedHome && s.rules.bonusOnHome) bonus = 'home';
    else if (value === 6 && s.rules.bonusOnSix) bonus = 'six';
  }

  if (bonus) {
    events.push({ type: 'bonus', color, reason: bonus });
    s.phase = 'roll';
    s.dice = null;
    s.triesUsed = 0;
  } else {
    passTurn(s);
  }
  s.events = events;
  return s;
}

/** Rolls a fair six-sided die, using the browser's cryptographic randomness when there is one. */
export function rollDie(random: () => number = defaultRandom): number {
  return 1 + Math.floor(random() * 6);
}

function defaultRandom(): number {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.getRandomValues) {
    const buf = new Uint32Array(1);
    c.getRandomValues(buf);
    return buf[0] / 2 ** 32;
  }
  return Math.random();
}

/** Each player rolls; the highest starts, and ties roll again. Returns the rolls shown and the winner. */
export function rollForFirst(count: number, random: () => number = defaultRandom): { rounds: number[][]; first: number } {
  const rounds: number[][] = [];
  let contenders = Array.from({ length: count }, (_, i) => i);
  for (;;) {
    const values = Array(count).fill(0);
    for (const i of contenders) values[i] = rollDie(random);
    rounds.push(values);
    const best = Math.max(...contenders.map((i) => values[i]));
    contenders = contenders.filter((i) => values[i] === best);
    if (contenders.length === 1) return { rounds, first: contenders[0] };
  }
}

/** Where each colour stands: tokens home, and how far along all four are (0 to 1). */
export function standings(s: GameState): { color: Color; home: number; progress: number }[] {
  return s.players.map((p) => {
    const toks = s.tokens[p.color];
    return {
      color: p.color,
      home: toks.filter((t) => t === HOME).length,
      progress: toks.reduce((sum, t) => sum + Math.max(0, t + 1), 0) / (4 * (HOME + 1)),
    };
  });
}

/** Start square of a colour, as a track index. */
export function startIndexOf(color: Color): number {
  return START_INDEX[color];
}
