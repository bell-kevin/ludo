import { load, save } from './storage.ts';

export type Speed = 'relaxed' | 'normal' | 'fast';
export type ThemeChoice = 'system' | 'light' | 'dark';

export interface Settings {
  sound: boolean;
  vibrate: boolean;
  speed: Speed;
  /** Move automatically when the roll leaves only one possible move. */
  autoMove: boolean;
  /** Turn the board so the first human player's yard is at the bottom left. */
  rotateBoard: boolean;
  theme: ThemeChoice;
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  vibrate: true,
  speed: 'normal',
  autoMove: true,
  rotateBoard: true,
  theme: 'system',
};

const KEY = 'ludo:settings';

export const loadSettings = (): Settings => load(KEY, DEFAULT_SETTINGS);
export const saveSettings = (s: Settings): void => save(KEY, s);

/** Milliseconds for one square of token movement, and the pause before a computer acts. */
export function timing(speed: Speed): { step: number; think: number; hold: number; roll: number } {
  switch (speed) {
    case 'relaxed':
      return { step: 210, think: 900, hold: 1300, roll: 800 };
    case 'fast':
      return { step: 80, think: 250, hold: 600, roll: 420 };
    default:
      return { step: 140, think: 550, hold: 950, roll: 650 };
  }
}
