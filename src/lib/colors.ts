import type { Color } from '../engine/types.ts';

/** Display colours for each side: the main colour, a pale tint and a deep shade. */
export const PALETTE: Record<Color, { main: string; light: string; dark: string; label: string }> = {
  red: { main: '#e23b3f', light: '#ffc9ca', dark: '#9e1b1f', label: 'Red' },
  green: { main: '#26a050', light: '#bdf0cc', dark: '#13692f', label: 'Green' },
  yellow: { main: '#f2b705', light: '#ffeaa8', dark: '#a87b00', label: 'Yellow' },
  blue: { main: '#2672e0', light: '#c2dbff', dark: '#13479a', label: 'Blue' },
};
