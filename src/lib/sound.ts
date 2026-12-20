/**
 * Tiny synthesized sound effects (no audio files to download). The audio
 * context is only created after the first tap or key press, as browsers require.
 */
let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean): void {
  enabled = on;
}

function audio(): AudioContext | null {
  if (!enabled) return null;
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx ??= new Ctor();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, length: number, type: OscillatorType = 'sine', volume = 0.12, slideTo?: number): void {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

function clatter(start: number): void {
  const a = audio();
  if (!a) return;
  const length = 0.045;
  const buffer = a.createBuffer(1, Math.floor(a.sampleRate * length), a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const src = a.createBufferSource();
  src.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800 + Math.random() * 1600;
  const gain = a.createGain();
  gain.gain.value = 0.35;
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(a.currentTime + start);
}

export const sounds = {
  /** Unlocks audio on the first user gesture. */
  unlock: () => void audio(),
  roll: () => {
    for (let i = 0; i < 6; i++) clatter(i * 0.07 + Math.random() * 0.03);
  },
  step: () => tone(520 + Math.random() * 60, 0, 0.06, 'triangle', 0.07),
  enter: () => {
    tone(392, 0, 0.1, 'triangle', 0.1);
    tone(587, 0.08, 0.14, 'triangle', 0.1);
  },
  six: () => {
    tone(659, 0, 0.12, 'sine', 0.1);
    tone(988, 0.1, 0.18, 'sine', 0.1);
  },
  capture: () => {
    tone(440, 0, 0.32, 'sawtooth', 0.08, 110);
    tone(220, 0.05, 0.3, 'square', 0.04, 80);
  },
  home: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.2, 'triangle', 0.1)),
  noMove: () => tone(220, 0, 0.22, 'sine', 0.08, 160),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.28, 'triangle', 0.11)),
};

export function buzz(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported */
  }
}
