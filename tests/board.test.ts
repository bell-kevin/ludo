import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cellOf, HOME_COLUMN, SAFE_SQUARES, START_INDEX, TRACK, trackIndex } from '../src/engine/board.ts';
import { COLORS, LAST_TRACK } from '../src/engine/types.ts';

test('the track is a closed loop of 52 distinct squares, each next to the one before', () => {
  assert.equal(TRACK.length, 52);
  assert.equal(new Set(TRACK.map((c) => `${c.row},${c.col}`)).size, 52);
  for (let i = 0; i < TRACK.length; i++) {
    const a = TRACK[i];
    const b = TRACK[(i + 1) % TRACK.length];
    const step = Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
    // Neighbouring squares share an edge, except where the track turns a corner of the cross diagonally.
    assert.ok(step === 1 || (Math.abs(a.row - b.row) === 1 && Math.abs(a.col - b.col) === 1), `squares ${i} and ${i + 1}`);
  }
});

test('the track stays on the arms of the cross and off the yards and centre', () => {
  for (const { row, col } of TRACK) {
    const inArm = (row >= 6 && row <= 8) || (col >= 6 && col <= 8);
    const inCentre = row >= 6 && row <= 8 && col >= 6 && col <= 8;
    assert.ok(inArm && !inCentre, `${row},${col}`);
  }
});

test('start squares are 13 apart, one per colour, and there are 8 safe squares', () => {
  assert.deepEqual(COLORS.map((c) => START_INDEX[c]), [0, 13, 26, 39]);
  assert.equal(SAFE_SQUARES.size, 8);
});

test("each colour's last track square sits right beside the start of its home column", () => {
  for (const color of COLORS) {
    const last = cellOf(color, LAST_TRACK)!;
    const firstHome = HOME_COLUMN[color][0];
    assert.equal(Math.abs(last.row - firstHome.row) + Math.abs(last.col - firstHome.col), 1, color);
    // And it is the square just before that colour's start, going round.
    assert.equal(trackIndex(color, LAST_TRACK), (START_INDEX[color] + 50) % 52);
  }
});

test('home columns lead towards the centre and never overlap the track', () => {
  const track = new Set(TRACK.map((c) => `${c.row},${c.col}`));
  for (const color of COLORS) {
    const col = HOME_COLUMN[color];
    assert.equal(col.length, 5);
    for (const c of col) assert.ok(!track.has(`${c.row},${c.col}`));
    const last = col[4];
    assert.ok(Math.abs(last.row - 7) + Math.abs(last.col - 7) === 2, `${color} ends beside the centre`);
  }
});
