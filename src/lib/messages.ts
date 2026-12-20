import type { Color, GameEvent, GameState } from '../engine/types.ts';
import { HOME, YARD } from '../engine/types.ts';

export type Tone = 'info' | 'good' | 'bad' | 'win';

const ORDINAL = ['', '1st', '2nd', '3rd', '4th'];

export function nameOf(s: GameState, color: Color): string {
  return s.players.find((p) => p.color === color)?.name ?? color;
}

/** Turns the events of one action into a short line for the status bar. */
export function describeEvents(s: GameState, events: GameEvent[]): { text: string; tone: Tone } | null {
  const parts: string[] = [];
  let tone: Tone = 'info';
  for (const e of events) {
    switch (e.type) {
      case 'no-move':
        parts.push(e.value === 6 ? `No move with a 6.` : `No move with a ${e.value}.`);
        tone = 'bad';
        break;
      case 'three-sixes':
        parts.push(`Three 6s in a row! ${nameOf(s, e.color)}'s turn is over.`);
        tone = 'bad';
        break;
      case 'capture':
        parts.push(`${nameOf(s, e.color)} captured ${e.count > 1 ? `${e.count} of ${nameOf(s, e.victim)}'s tokens` : nameOf(s, e.victim)}!`);
        tone = 'good';
        break;
      case 'bounced':
        parts.push(`Bounced off ${nameOf(s, e.by)}'s block, back to the yard.`);
        tone = 'bad';
        break;
      case 'home':
        parts.push('A token made it home!');
        tone = 'good';
        break;
      case 'move':
        if (e.move.from === YARD && !e.move.bounced) parts.push(`${nameOf(s, e.move.color)} brings a token out.`);
        break;
      case 'retry':
        parts.push(`${e.triesLeft} ${e.triesLeft === 1 ? 'try' : 'tries'} left to roll out.`);
        break;
      case 'bonus':
        parts.push(e.reason === 'six' ? 'Rolled a 6: roll again.' : 'Roll again.');
        if (tone === 'info') tone = 'good';
        break;
      case 'finished':
        parts.push(`${nameOf(s, e.color)} finishes ${ORDINAL[e.place]}!`);
        tone = 'win';
        break;
      case 'game-over':
        parts.push('Game over.');
        tone = 'win';
        break;
      default:
        break;
    }
  }
  if (parts.length === 0) return null;
  return { text: parts.join(' '), tone };
}

export function tokensHome(s: GameState, color: Color): number {
  return s.tokens[color].filter((t) => t === HOME).length;
}
