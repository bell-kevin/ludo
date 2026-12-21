import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canResume, validSetup } from '../src/lib/validateSave.ts';
import { roll } from '../src/engine/rules.ts';
import { COLORS, DEFAULT_RULES } from '../src/engine/types.ts';
import { game, human } from './helpers.ts';

const setup = {
  rules: DEFAULT_RULES, start: 'first' as const,
  seats: COLORS.map((c) => c === 'green' || c === 'blue' ? { ...human(c), kind: 'off' as const } : human(c)),
};

test('a two-seat game can resume between turns and before moving a token', () => {
  const g = game(['red', 'yellow']);
  assert.ok(canResume(g, setup));
  assert.ok(canResume(roll(g, 6), setup));
});

test('partial saves and unplayable rolls do not offer resume', () => {
  const g = game(['red', 'yellow']);
  assert.equal(validSetup({ ...setup, seats: [null, null] }), false);
  assert.equal(canResume({ ...g, players: [] }, setup), false);
  assert.equal(canResume({ ...g, current: 3 }, setup), false);
  assert.equal(canResume({ ...g, tokens: { ...g.tokens, blue: [] } }, setup), false);
  assert.equal(canResume({ ...g, phase: 'move', dice: 1 }, setup), false);
  assert.equal(canResume({ ...g, phase: 'over' }, setup), false);
});
