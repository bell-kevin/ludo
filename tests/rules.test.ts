import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyMove, createGame, currentColor, legalMoves, pathOf, roll, rollForFirst } from '../src/engine/rules.ts';
import { trackIndex } from '../src/engine/board.ts';
import { HOME, YARD } from '../src/engine/types.ts';
import { game, human, place } from './helpers.ts';

const tokenMove = (s: ReturnType<typeof game>, token: number) => applyMove(s, { token });

test('players sit clockwise whatever order they are given in', () => {
  const s = createGame([human('blue'), human('red'), human('yellow')]);
  assert.deepEqual(s.players.map((p) => p.color), ['red', 'yellow', 'blue']);
});

test('Ludo needs 2 to 4 players with different colours', () => {
  assert.throws(() => createGame([human('red')]));
  assert.throws(() => createGame([human('red'), human('red')]));
});

test('every token starts in the yard, so only a 6 lets you move', () => {
  const s = game(['red', 'yellow']);
  for (const v of [1, 2, 3, 4, 5]) assert.equal(legalMoves(s, v).length, 0, `roll ${v}`);
  const six = legalMoves(s, 6);
  assert.equal(six.length, 1, 'tokens in the yard make the same move, so it is listed once');
  assert.equal(six[0].to, 0);
});

test('a roll with no legal move passes the turn', () => {
  const s = roll(game(['red', 'yellow']), 3);
  assert.equal(currentColor(s), 'yellow');
  assert.equal(s.phase, 'roll');
  assert.ok(s.events.some((e) => e.type === 'no-move'));
});

test('a 6 brings a token out onto the start square and earns another roll', () => {
  let s = roll(game(['red', 'yellow']), 6);
  assert.equal(s.phase, 'move');
  s = tokenMove(s, 0);
  assert.equal(s.tokens.red[0], 0);
  assert.equal(currentColor(s), 'red');
  assert.equal(s.phase, 'roll');
  assert.ok(s.events.some((e) => e.type === 'bonus' && e.reason === 'six'));
});

test('a 6 can move a token already out instead of bringing a new one out', () => {
  const s = roll(place(game(['red', 'yellow']), 'red', [10]), 6);
  const moves = legalMoves(s, 6);
  assert.deepEqual(moves.map((m) => [m.from, m.to]).sort(), [[-1, 0], [10, 16]].sort());
});

test('the one-or-six house rule lets a 1 bring a token out', () => {
  const s = game(['red', 'yellow'], { enterOn: 'one-or-six' });
  assert.equal(legalMoves(s, 1).length, 1);
  assert.equal(legalMoves(s, 2).length, 0);
});

test('a non-6 passes the turn after moving', () => {
  let s = roll(place(game(['red', 'yellow']), 'red', [0]), 4);
  s = tokenMove(s, 0);
  assert.equal(s.tokens.red[0], 4);
  assert.equal(currentColor(s), 'yellow');
});

test('a third 6 in a row is cancelled and the turn passes', () => {
  let s = place(game(['red', 'yellow']), 'red', [0]);
  s = tokenMove(roll(s, 6), 0); // 6
  s = tokenMove(roll(s, 6), 0); // 12
  assert.equal(s.tokens.red[0], 12);
  s = roll(s, 6);
  assert.ok(s.events.some((e) => e.type === 'three-sixes'));
  assert.equal(currentColor(s), 'yellow');
  assert.equal(s.tokens.red[0], 12, 'the third 6 is not moved');
});

test('with the three-sixes rule off, sixes keep coming', () => {
  let s = place(game(['red', 'yellow'], { threeSixesForfeit: false }), 'red', [0]);
  for (let i = 0; i < 4; i++) s = tokenMove(roll(s, 6), 0);
  assert.equal(s.tokens.red[0], 24);
  assert.equal(currentColor(s), 'red');
});

test('a 6 with no legal move still earns another roll', () => {
  // Red's only token out is 3 from home, so a 6 overshoots; the others are home.
  const s = roll(place(game(['red', 'yellow']), 'red', [HOME - 3, HOME, HOME, HOME]), 6);
  assert.equal(currentColor(s), 'red');
  assert.equal(s.phase, 'roll');
});

test('landing on a lone opponent sends it back to its yard and earns another roll', () => {
  let s = game(['red', 'yellow']);
  place(s, 'red', [3]);
  // Yellow's token at progress 30 sits on track square (26 + 30) % 52 = 4, which is red's progress 4.
  place(s, 'yellow', [30]);
  assert.equal(trackIndex('yellow', 30), trackIndex('red', 4));
  s = roll(s, 1);
  const [m] = legalMoves(s, 1);
  assert.deepEqual(m.captures, [{ color: 'yellow', token: 0 }]);
  s = tokenMove(s, 0);
  assert.equal(s.tokens.yellow[0], YARD);
  assert.equal(s.captures.red, 1);
  assert.equal(currentColor(s), 'red', 'capture bonus');
});

test('no capture bonus when that house rule is off', () => {
  let s = place(place(game(['red', 'yellow'], { bonusOnCapture: false }), 'red', [3]), 'yellow', [30]);
  s = tokenMove(roll(s, 1), 0);
  assert.equal(s.tokens.yellow[0], YARD);
  assert.equal(currentColor(s), 'yellow');
});

test('nobody is captured on a safe square (start squares and stars)', () => {
  // Red's star square is progress 8. Put yellow there: (26 + p) % 52 = 8, so p = 34.
  let s = place(place(game(['red', 'yellow']), 'red', [5]), 'yellow', [34]);
  s = roll(s, 3);
  assert.deepEqual(legalMoves(s, 3)[0].captures, []);
  s = tokenMove(s, 0);
  assert.equal(s.tokens.yellow[0], 34, 'both share the star');
});

test('with safe squares off, a star square is an ordinary square', () => {
  let s = place(place(game(['red', 'yellow'], { safeSquares: false }), 'red', [5]), 'yellow', [34]);
  s = tokenMove(roll(s, 3), 0);
  assert.equal(s.tokens.yellow[0], YARD);
});

test("with safe squares off, coming out onto an opponent on your start square captures it", () => {
  // Yellow at progress 26 is on track square 0, red's start.
  let s = place(game(['red', 'yellow'], { safeSquares: false }), 'yellow', [26]);
  s = tokenMove(roll(s, 6), 0);
  assert.equal(s.tokens.yellow[0], YARD);
});

test('a barrier of two opposing tokens cannot be passed or landed on', () => {
  // Yellow pair on red's progress 10: (26 + p) % 52 = 10, p = 36.
  const s = place(place(game(['red', 'yellow']), 'red', [7, 2]), 'yellow', [36, 36]);
  const moves = legalMoves(s, 4);
  // Token at 7 would pass 10; token at 2 lands on 6, short of it, so it may move.
  assert.deepEqual(moves.map((m) => m.from), [2]);
  assert.equal(legalMoves(s, 3).some((m) => m.from === 7), false, 'cannot land on it either');
});

test('your own pair never blocks you', () => {
  const s = place(game(['red', 'yellow']), 'red', [5, 10, 10]);
  assert.ok(legalMoves(s, 6).some((m) => m.from === 5 && m.to === 11));
});

test('with blocks off, landing on a pair captures both tokens', () => {
  let s = place(place(game(['red', 'yellow'], { blocks: 'none' }), 'red', [7]), 'yellow', [36, 36]);
  s = tokenMove(roll(s, 3), 0);
  assert.deepEqual(s.tokens.yellow.slice(0, 2), [YARD, YARD]);
  assert.equal(s.captures.red, 2);
});

test('with the bounce rule, landing on a pair sends the mover home instead', () => {
  let s = place(place(game(['red', 'yellow'], { blocks: 'bounce' }), 'red', [7]), 'yellow', [36, 36]);
  s = roll(s, 3);
  assert.equal(legalMoves(s, 3)[0].bounced, true);
  s = tokenMove(s, 0);
  assert.equal(s.tokens.red[0], YARD);
  assert.deepEqual(s.tokens.yellow.slice(0, 2), [36, 36]);
  // And passing a pair is allowed under bounce.
  const t = place(place(game(['red', 'yellow'], { blocks: 'bounce' }), 'red', [7]), 'yellow', [36, 36]);
  assert.equal(legalMoves(t, 5)[0].to, 12);
});

test('tokens turn into their own home column after 50 squares, where nobody else can go', () => {
  let s = place(game(['red', 'yellow']), 'red', [48]);
  s = tokenMove(roll(s, 5), 0);
  assert.equal(s.tokens.red[0], 53);
  assert.deepEqual(pathOf({ from: 48, to: 53 }), [49, 50, 51, 52, 53]);
});

test('finishing needs an exact roll', () => {
  const s = place(game(['red', 'yellow']), 'red', [53]);
  assert.equal(legalMoves(s, 4).length, 0, 'overshoots');
  assert.equal(legalMoves(s, 3)[0].to, HOME);
});

test('getting a token home earns another roll', () => {
  let s = place(game(['red', 'yellow']), 'red', [53]);
  s = tokenMove(roll(s, 3), 0);
  assert.equal(s.tokens.red[0], HOME);
  assert.equal(currentColor(s), 'red');
  assert.ok(s.events.some((e) => e.type === 'bonus' && e.reason === 'home'));
});

test('the first player home wins; in a two-player game that ends it', () => {
  let s = place(game(['red', 'yellow']), 'red', [HOME, HOME, HOME, 55]);
  s = tokenMove(roll(s, 1), 3);
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.finished, ['red', 'yellow']);
});

test('with play to the end, the others keep racing for second and third', () => {
  let s = place(game(['red', 'green', 'yellow']), 'red', [HOME, HOME, HOME, 55]);
  s = tokenMove(roll(s, 1), 3);
  assert.equal(s.phase, 'roll');
  assert.equal(currentColor(s), 'green');
  assert.deepEqual(s.finished, ['red']);
  // Green finishes next; only yellow is left, so it takes last place and the game ends.
  place(s, 'green', [HOME, HOME, HOME, 54]);
  s = tokenMove(roll(s, 2), 3);
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.finished, ['red', 'green', 'yellow']);
});

test('finished players are skipped', () => {
  let s = place(game(['red', 'green', 'yellow']), 'red', [HOME, HOME, HOME, 55]);
  s = tokenMove(roll(s, 1), 3); // red done
  s = roll(s, 2); // green has nothing out
  assert.equal(currentColor(s), 'yellow');
  s = roll(s, 2); // yellow has nothing out
  assert.equal(currentColor(s), 'green', 'red is skipped');
});

test('with first-past-the-post, the game ends on the first winner and ranks the rest by progress', () => {
  let s = game(['red', 'green', 'yellow'], { playToTheEnd: false });
  place(s, 'red', [HOME, HOME, HOME, 55]);
  place(s, 'green', [10]);
  place(s, 'yellow', [HOME, 20]);
  s = tokenMove(roll(s, 1), 3);
  assert.equal(s.phase, 'over');
  const over = s.events.find((e) => e.type === 'game-over');
  assert.deepEqual(over && over.type === 'game-over' && over.ranking, ['red', 'yellow', 'green']);
});

test('three tries to roll out when nothing is on the board', () => {
  let s = game(['red', 'yellow'], { threeTriesToEnter: true });
  s = roll(s, 2);
  assert.equal(currentColor(s), 'red');
  s = roll(s, 3);
  assert.equal(currentColor(s), 'red');
  s = roll(s, 4);
  assert.equal(currentColor(s), 'yellow', 'third miss passes the turn');
});

test('the three-tries rule does not apply with a token out', () => {
  let s = place(game(['red', 'yellow'], { threeTriesToEnter: true }), 'red', [54]);
  s = roll(s, 5);
  assert.equal(currentColor(s), 'yellow');
});

test('moves are rejected out of turn or when illegal', () => {
  const s = game(['red', 'yellow']);
  assert.throws(() => applyMove(s, { token: 0 }));
  const rolled = roll(s, 6);
  assert.throws(() => roll(rolled, 2));
  assert.throws(() => roll(s, 7));
});

test('a token home cannot move again', () => {
  const s = place(game(['red', 'yellow']), 'red', [HOME, 10]);
  assert.deepEqual(legalMoves(s, 2).map((m) => m.from), [10]);
});

test('rolling for first place always picks one player, re-rolling ties', () => {
  const seq = [0.9, 0.9, 0.1, 0.95, 0.2];
  let i = 0;
  const { rounds, first } = rollForFirst(3, () => seq[i++]);
  assert.equal(rounds.length, 2);
  assert.equal(first, 0);
});

test('random games always finish with a full, legal ranking', () => {
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  for (let g = 0; g < 40; g++) {
    let s = createGame([human('red'), human('green'), human('yellow'), human('blue')], {
      enterOn: 'six', bonusOnSix: true, threeSixesForfeit: g % 2 === 0, bonusOnCapture: true, bonusOnHome: true,
      safeSquares: g % 3 !== 0, blocks: (['none', 'barrier', 'bounce'] as const)[g % 3], threeTriesToEnter: g % 4 === 0, playToTheEnd: true,
    });
    let steps = 0;
    while (s.phase !== 'over') {
      if (++steps > 20000) assert.fail('game did not finish');
      if (s.phase === 'roll') s = roll(s, 1 + Math.floor(rand() * 6));
      else {
        const moves = legalMoves(s, s.dice!);
        s = applyMove(s, moves[Math.floor(rand() * moves.length)]);
      }
      for (const p of s.players) for (const t of s.tokens[p.color]) assert.ok(t >= YARD && t <= HOME);
    }
    assert.equal(s.finished.length, 4);
    assert.equal(new Set(s.finished).size, 4);
  }
});
