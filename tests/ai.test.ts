import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseMove, danger } from '../src/engine/ai.ts';
import { applyMove, createGame, legalMoves, roll } from '../src/engine/rules.ts';
import type { AiLevel, Player } from '../src/engine/types.ts';
import { HOME } from '../src/engine/types.ts';
import { game, place } from './helpers.ts';

const pick = (s: ReturnType<typeof game>, value: number, level: AiLevel = 'hard') => {
  const rolled = roll(s, value);
  return chooseMove(rolled, legalMoves(rolled, value), level, () => 0.99);
};

test('it takes a capture when one is there', () => {
  // Red tokens at 3 and 20; yellow lone token on red's progress 4 (yellow 30).
  const s = place(place(game(['red', 'yellow']), 'red', [3, 20]), 'yellow', [30]);
  assert.equal(pick(s, 1).from, 3);
  assert.equal(pick(s, 1, 'normal').from, 3);
});

test('it brings a token home rather than shuffling another along', () => {
  const s = place(game(['red', 'yellow']), 'red', [52, 15]);
  assert.equal(pick(s, 4).to, HOME);
});

test('it brings a token out on a 6 when the board is quiet', () => {
  const s = place(game(['red', 'yellow']), 'red', [20]);
  assert.equal(pick(s, 6).from, -1);
});

test('it steps a threatened token to safety', () => {
  // Red at 46 has a yellow token two squares behind it; a 5 takes it into the home column.
  // Red's other token at 20 is in no danger.
  const s = place(place(game(['red', 'yellow']), 'red', [46, 20]), 'yellow', [18]);
  assert.ok(danger(s, 'red', 46) > 0);
  assert.equal(pick(s, 5).from, 46);
});

test('danger is zero on safe squares and in the home column', () => {
  const s = place(game(['red', 'yellow']), 'yellow', [30]);
  assert.equal(danger(s, 'red', 8), 0, 'star square');
  assert.equal(danger(s, 'red', 52), 0, 'home column');
  assert.ok(danger(s, 'red', 6) > 0, 'two in front of a yellow token');
});

test('easy, normal and hard all pick legal moves and play whole games', () => {
  const players: Player[] = [
    { color: 'red', name: 'A', kind: 'ai', level: 'easy' },
    { color: 'green', name: 'B', kind: 'ai', level: 'normal' },
    { color: 'yellow', name: 'C', kind: 'ai', level: 'hard' },
    { color: 'blue', name: 'D', kind: 'ai', level: 'hard' },
  ];
  let seed = 11;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  for (let g = 0; g < 6; g++) {
    let s = createGame(players);
    while (s.phase !== 'over') {
      if (s.phase === 'roll') s = roll(s, 1 + Math.floor(rand() * 6));
      else {
        const moves = legalMoves(s, s.dice!);
        const m = chooseMove(s, moves, s.players[s.current].level, rand);
        assert.ok(moves.includes(m));
        s = applyMove(s, m);
      }
    }
    assert.equal(s.finished.length, 4);
  }
});

test('hard beats easy far more often than not', () => {
  let seed = 3;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  let hardWins = 0;
  const games = 60;
  for (let g = 0; g < games; g++) {
    const players: Player[] = [
      { color: 'red', name: 'Hard', kind: 'ai', level: g % 2 ? 'hard' : 'easy' },
      { color: 'yellow', name: 'Easy', kind: 'ai', level: g % 2 ? 'easy' : 'hard' },
    ];
    let s = createGame(players, undefined, g % 2);
    while (s.phase !== 'over') {
      if (s.phase === 'roll') s = roll(s, 1 + Math.floor(rand() * 6));
      else s = applyMove(s, chooseMove(s, legalMoves(s, s.dice!), s.players[s.current].level, rand));
    }
    const winner = s.players.find((p) => p.color === s.finished[0])!;
    if (winner.level === 'hard') hardWins++;
  }
  assert.ok(hardWins / games > 0.6, `hard won ${hardWins} of ${games}`);
});
