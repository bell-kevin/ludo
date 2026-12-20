import type { CSSProperties } from 'react';

/** Which pips (on a 3 by 3 grid, numbered 0 to 8) show for each face. */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** Cube rotation that brings each face to the front. */
const FACE_ROTATION: Record<number, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(-90deg) rotateY(0deg)',
  3: 'rotateX(0deg) rotateY(-90deg)',
  4: 'rotateX(0deg) rotateY(90deg)',
  5: 'rotateX(90deg) rotateY(0deg)',
  6: 'rotateX(0deg) rotateY(180deg)',
};

/** Where each face sits on the cube (opposite faces add up to 7). */
const FACE_PLACE: Record<number, string> = {
  1: 'rotateY(0deg)',
  6: 'rotateY(180deg)',
  3: 'rotateY(90deg)',
  4: 'rotateY(-90deg)',
  2: 'rotateX(90deg)',
  5: 'rotateX(-90deg)',
};

interface DiceProps {
  value: number | null;
  rolling: boolean;
  /** Colour of the pips: the player whose die it is. */
  color: string;
  /** Edge length in pixels; leave out to let the stylesheet size it. */
  size?: number;
}

/** A 3D die that tumbles while rolling and settles on `value`. */
export function Dice({ value, rolling, color, size }: DiceProps) {
  const face = value ?? 6;
  // Without a size, the stylesheet picks one to suit the screen.
  const style = { ...(size ? { '--dice-size': `${size}px` } : {}), '--pip': color } as CSSProperties;
  return (
    <div className="dice-scene" style={style} aria-hidden="true">
      <div className={`dice-cube ${rolling ? 'dice-rolling' : ''}`} style={rolling ? undefined : { transform: FACE_ROTATION[face] }}>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="dice-face" style={{ transform: `${FACE_PLACE[n]} translateZ(calc(var(--dice-size) / 2))` }}>
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} className={PIPS[n].includes(i) ? 'pip' : 'pip pip-off'} />
            ))}
          </div>
        ))}
      </div>
      <div className="dice-shadow" />
    </div>
  );
}
