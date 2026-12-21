/**
 * The game controller: holds the current game, rolls the die, animates
 * tokens square by square, plays sounds, runs the computer players and
 * saves the game so a refresh or a closed tab doesn't lose it.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { chooseMove } from '../engine/ai.ts';
import { applyMove, createGame, currentColor, legalMoves, pathOf, roll, rollDie, rollForFirst } from '../engine/rules.ts';
import type { AiLevel, Color, GameState, Move, Player, Progress, Rules } from '../engine/types.ts';
import { YARD } from '../engine/types.ts';
import { describeEvents, nameOf } from '../lib/messages.ts';
import type { Tone } from '../lib/messages.ts';
import type { Settings } from '../lib/settings.ts';
import { timing } from '../lib/settings.ts';
import { buzz, sounds } from '../lib/sound.ts';
import { canResume } from '../lib/validateSave.ts';
import { loadRaw, remove, save } from '../lib/storage.ts';

export interface Seat {
  color: Color;
  kind: 'off' | 'human' | 'ai';
  name: string;
  level: AiLevel;
}

export interface Setup {
  seats: Seat[];
  rules: Rules;
  /** 'roll': everyone rolls and the highest starts; 'first': the first seat clockwise from red starts. */
  start: 'roll' | 'first';
}

interface Saved {
  game: GameState;
  setup: Setup;
  version: 1;
}

const SAVE_KEY = 'ludo:game';

export function loadSavedGame(): Saved | null {
  const saved = loadRaw<Saved>(SAVE_KEY);
  return saved?.version === 1 && canResume(saved.game, saved.setup) ? saved : null;
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function useGame(settings: Settings) {
  const [game, setGame] = useState<GameState | null>(null);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [display, setDisplay] = useState<Record<Color, Progress[]> | null>(null);
  const [moving, setMoving] = useState<{ color: Color; token: number } | null>(null);
  const [rolling, setRolling] = useState(false);
  const [dice, setDice] = useState<{ value: number; color: Color } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: Tone; id: number } | null>(null);

  const gameRef = useRef<GameState | null>(null);
  const epoch = useRef(0);
  const settingsRef = useRef(settings);
  const timers = useRef<number[]>([]);
  // The move step re-enters itself through this ref, so every scheduled call runs the latest version.
  const doMoveRef = useRef<(move: Move) => void>(() => {});
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const later = useCallback((fn: () => void, ms: number) => {
    const mine = epoch.current;
    const id = window.setTimeout(() => {
      if (epoch.current === mine) fn();
    }, ms);
    timers.current.push(id);
  }, []);

  const say = useCallback((text: string, tone: Tone = 'info') => {
    setMessage({ text, tone, id: Date.now() + Math.random() });
  }, []);

  const commit = useCallback((next: GameState) => {
    gameRef.current = next;
    setGame(next);
  }, []);

  const reset = useCallback(() => {
    epoch.current++;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setDisplay(null);
    setMoving(null);
    setRolling(false);
    setBusy(false);
  }, []);

  const start = useCallback(
    (cfg: Setup) => {
      reset();
      const players: Player[] = cfg.seats
        .filter((s) => s.kind !== 'off')
        .map((s) => ({ color: s.color, name: s.name.trim() || defaultName(s), kind: s.kind === 'ai' ? 'ai' : 'human', level: s.level }));
      const seated = [...players].sort((a, b) => order(a.color) - order(b.color));
      let first = 0;
      let opening = `${seated[0].name} goes first.`;
      if (cfg.start === 'roll') {
        const result = rollForFirst(seated.length);
        first = result.first;
        const last = result.rounds[result.rounds.length - 1];
        opening = `${seated[first].name} rolled highest (${last[first]}) and goes first.${result.rounds.length > 1 ? ' Ties rolled again.' : ''}`;
      }
      const g = createGame(seated, cfg.rules, first);
      setSetup(cfg);
      setDice(null);
      commit(g);
      say(opening);
    },
    [commit, reset, say],
  );

  const resume = useCallback(
    (saved: Saved) => {
      reset();
      setSetup(saved.setup);
      setDice(null);
      commit(saved.game);
      say(`Welcome back. It's ${nameOf(saved.game, currentColor(saved.game))}'s turn.`);
    },
    [commit, reset, say],
  );

  const quit = useCallback(() => {
    reset();
    gameRef.current = null;
    setGame(null);
    remove(SAVE_KEY);
  }, [reset]);

  /** Plays the sounds and messages for what just happened. */
  const react = useCallback(
    (next: GameState) => {
      const ev = next.events;
      const has = (t: string) => ev.some((e) => e.type === t);
      if (has('game-over') || has('finished')) sounds.win();
      else if (has('capture')) {
        sounds.capture();
        if (settingsRef.current.vibrate) buzz([40, 40, 80]);
      } else if (has('home')) sounds.home();
      else if (has('bounced') || has('three-sixes') || has('no-move')) sounds.noMove();
      else if (ev.some((e) => e.type === 'move' && e.move.from === YARD)) sounds.enter();
      else if (ev.some((e) => e.type === 'bonus' && e.reason === 'six')) sounds.six();
      const m = describeEvents(next, ev);
      if (m) say(m.text, m.tone);
    },
    [say],
  );

  const doMove = useCallback(
    (move: Move) => {
      const g = gameRef.current;
      if (!g || g.phase !== 'move') return;
      const next = applyMove(g, move);
      setBusy(true);
      const t = timing(settingsRef.current.speed);
      const path = pathOf(move);
      if (move.bounced) path.push(YARD);
      const finish = () => {
        setMoving(null);
        setDisplay(null);
        commit(next);
        react(next);
        const captured = next.events.some((e) => e.type === 'capture' || e.type === 'bounced');
        later(() => setBusy(false), captured ? 450 : 120);
      };
      if (reducedMotion()) {
        finish();
        return;
      }
      setMoving({ color: move.color, token: move.token });
      const frame = (i: number) => {
        const tokens = { ...g.tokens, [move.color]: [...g.tokens[move.color]] } as Record<Color, Progress[]>;
        tokens[move.color][move.token] = path[i];
        setDisplay(tokens);
        sounds.step();
        if (i + 1 < path.length) later(() => frame(i + 1), t.step);
        else later(finish, t.step + 40);
      };
      frame(0);
    },
    [commit, later, react],
  );
  useEffect(() => {
    doMoveRef.current = doMove;
  }, [doMove]);

  const doRoll = useCallback(() => {
    const g = gameRef.current;
    if (!g || g.phase !== 'roll') return;
    sounds.unlock();
    const color = currentColor(g);
    const t = timing(settingsRef.current.speed);
    setBusy(true);
    setRolling(true);
    // A previous bonus or retry no longer applies once the die is rolling.
    setMessage(null);
    sounds.roll();
    later(
      () => {
        const value = rollDie();
        const next = roll(g, value);
        setRolling(false);
        setDice({ value, color });
        commit(next);
        if (next.phase === 'move') {
          // Only speak up for a 6; the die itself shows the roll.
          if (value === 6) sounds.six();
          const moves = legalMoves(next, value);
          const player = next.players[next.current];
          if (player.kind === 'human' && settingsRef.current.autoMove && moves.length === 1) {
            later(() => doMoveRef.current(moves[0]), Math.min(450, t.think));
          } else {
            later(() => setBusy(false), 60);
          }
        } else {
          react(next);
          later(() => setBusy(false), t.hold);
        }
      },
      reducedMotion() ? 50 : t.roll,
    );
  }, [commit, later, react]);

  // Computer players act on their own after a short pause.
  useEffect(() => {
    if (!game || busy || game.phase === 'over') return;
    const player = game.players[game.current];
    if (player.kind !== 'ai') return;
    const t = timing(settingsRef.current.speed);
    const id = window.setTimeout(() => {
      const g = gameRef.current;
      if (!g || g !== game) return;
      if (g.phase === 'roll') doRoll();
      else if (g.phase === 'move' && g.dice !== null) {
        const moves = legalMoves(g, g.dice);
        doMove(chooseMove(g, moves, player.level));
      }
    }, game.phase === 'roll' ? t.think : Math.max(200, t.think * 0.7));
    return () => window.clearTimeout(id);
  }, [game, busy, doRoll, doMove]);

  // Save after every settled action.
  useEffect(() => {
    if (!game || !setup || busy) return;
    if (game.phase === 'over') remove(SAVE_KEY);
    else save(SAVE_KEY, { game, setup, version: 1 } satisfies Saved);
  }, [game, setup, busy]);

  useEffect(() => () => reset(), [reset]);

  const current = game ? game.players[game.current] : null;
  const humanCanMove = !!game && !busy && game.phase === 'move' && current?.kind === 'human';
  const moves = humanCanMove && game.dice !== null ? legalMoves(game, game.dice) : [];
  const humanCanRoll = !!game && !busy && game.phase === 'roll' && current?.kind === 'human';

  return {
    game,
    setup,
    tokens: display ?? game?.tokens ?? null,
    moving,
    rolling,
    dice,
    busy,
    message,
    moves,
    humanCanRoll,
    humanCanMove,
    start,
    resume,
    quit,
    roll: doRoll,
    move: doMove,
  };
}

function order(c: Color): number {
  return ['red', 'green', 'yellow', 'blue'].indexOf(c);
}

export function defaultName(s: Pick<Seat, 'color' | 'kind' | 'level'>): string {
  const label = s.color[0].toUpperCase() + s.color.slice(1);
  return s.kind === 'ai' ? `${label} bot` : label;
}
