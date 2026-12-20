import { memo, useMemo } from 'react';
import type { KeyboardEvent } from 'react';
import { cellOf, HOME_COLUMN, pointOf, START_INDEX, STAR_SQUARES, TRACK, YARD_ORIGIN } from '../engine/board.ts';
import type { Color, Move, Progress } from '../engine/types.ts';
import { COLORS, HOME, LAST_TRACK, YARD } from '../engine/types.ts';
import { PALETTE } from '../lib/colors.ts';

export interface BoardProps {
  /** Where to draw each colour's tokens (positions mid-animation included). */
  tokens: Record<Color, Progress[]>;
  /** Colours taking part; the others' yards are drawn faded. */
  playing: Color[];
  current: Color | null;
  /** Moves the human player can make right now (empty when it isn't their move). */
  moves: Move[];
  /** The token that is hopping along, drawn on top. */
  moving: { color: Color; token: number } | null;
  /** Milliseconds per square, for the hop animation. */
  stepMs: number;
  /** Degrees to turn the board (0, 90, 180 or 270). */
  rotation: number;
  safeSquares: boolean;
  preview: Move | null;
  onPreview: (move: Move | null) => void;
  onMove: (move: Move) => void;
}

const STAR_PATH = starPath(0.34, 0.15);

function starPath(outer: number, inner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(r * Math.cos(a)).toFixed(3)},${(r * Math.sin(a)).toFixed(3)}`);
  }
  return `M${pts.join('L')}Z`;
}

/** Direction (degrees, 0 = right) a colour's tokens leave their start square. */
const START_DIRECTION: Record<Color, number> = { red: 0, green: 90, yellow: 180, blue: 270 };
/** Direction into the home column from the last track square. */
const HOME_DIRECTION: Record<Color, number> = { red: 0, green: 90, yellow: 180, blue: 270 };

const CENTRE_TRIANGLES: Record<Color, string> = {
  red: '6,6 6,9 7.5,7.5',
  green: '6,6 9,6 7.5,7.5',
  yellow: '9,6 9,9 7.5,7.5',
  blue: '6,9 9,9 7.5,7.5',
};

/** The static part of the board: yards, track, home columns and centre. */
const BoardBase = memo(function BoardBase({ playing, current, safeSquares }: { playing: Color[]; current: Color | null; safeSquares: boolean }) {
  const startCells = new Map(COLORS.map((c) => [START_INDEX[c], c]));
  const starCells = new Set(STAR_SQUARES);
  return (
    <g>
      <rect x={-0.1} y={-0.1} width={15.2} height={15.2} rx={0.5} className="board-frame" />
      {/* Track squares */}
      {TRACK.map((cell, i) => {
        const owner = startCells.get(i);
        return (
          <g key={`t${i}`} transform={`translate(${cell.col} ${cell.row})`}>
            <rect width={1} height={1} className="cell" style={owner ? { fill: PALETTE[owner].main } : undefined} />
            {owner && (
              <path
                d="M-0.22,-0.16 L0.12,-0.16 L0.12,-0.28 L0.3,0 L0.12,0.28 L0.12,0.16 L-0.22,0.16 Z"
                transform={`translate(0.5 0.5) rotate(${START_DIRECTION[owner]})`}
                className="start-arrow"
              />
            )}
            {safeSquares && starCells.has(i) && <path d={STAR_PATH} transform="translate(0.5 0.5)" className="star" />}
          </g>
        );
      })}
      {/* Arrows on each colour's turn-off square */}
      {COLORS.map((c) => {
        const cell = cellOf(c, LAST_TRACK)!;
        return (
          <path
            key={`a${c}`}
            d="M-0.2,-0.05 L0.08,-0.05 L0.08,-0.17 L0.26,0 L0.08,0.17 L0.08,0.05 L-0.2,0.05 Z"
            transform={`translate(${cell.col + 0.5} ${cell.row + 0.5}) rotate(${HOME_DIRECTION[c]})`}
            style={{ fill: PALETTE[c].main }}
            opacity={0.75}
          />
        );
      })}
      {/* Home columns */}
      {COLORS.map((c) =>
        HOME_COLUMN[c].map((cell, i) => (
          <rect key={`h${c}${i}`} x={cell.col} y={cell.row} width={1} height={1} className="cell" style={{ fill: PALETTE[c].main, opacity: 0.88 }} />
        )),
      )}
      {/* Yards */}
      {COLORS.map((c) => {
        const o = YARD_ORIGIN[c];
        const active = playing.includes(c);
        return (
          <g key={`y${c}`} transform={`translate(${o.col} ${o.row})`} opacity={active ? 1 : 0.35}>
            <rect width={6} height={6} rx={0.45} style={{ fill: PALETTE[c].main }} />
            {current === c && <rect x={0.08} y={0.08} width={5.84} height={5.84} rx={0.42} className="yard-glow" />}
            <rect x={0.8} y={0.8} width={4.4} height={4.4} rx={0.7} className="yard-inner" />
            {[0, 1, 2, 3].map((t) => {
              const x = t % 2 === 0 ? 1.85 : 4.15;
              const y = t < 2 ? 1.85 : 4.15;
              return <circle key={t} cx={x} cy={y} r={0.62} style={{ fill: PALETTE[c].light, stroke: PALETTE[c].main }} strokeWidth={0.08} />;
            })}
          </g>
        );
      })}
      {/* Centre home */}
      {COLORS.map((c) => (
        <polygon key={`c${c}`} points={CENTRE_TRIANGLES[c]} style={{ fill: PALETTE[c].main }} className="centre-triangle" />
      ))}
      <circle cx={7.5} cy={7.5} r={0.42} className="centre-hub" />
      {/* Grid lines over the cross */}
      <path d={gridPath()} className="grid-lines" />
    </g>
  );
});

function gridPath(): string {
  const parts: string[] = [];
  const square = (r: number, c: number) => parts.push(`M${c},${r}h1v1h-1Z`);
  for (const cell of TRACK) square(cell.row, cell.col);
  for (const c of COLORS) for (const cell of HOME_COLUMN[c]) square(cell.row, cell.col);
  return parts.join('');
}

/** How tokens sharing a square fan out, by how many share it. */
const STACK: Record<number, { dx: number; dy: number; s: number }[]> = {
  1: [{ dx: 0, dy: 0, s: 1 }],
  2: [
    { dx: -0.14, dy: -0.05, s: 0.74 },
    { dx: 0.14, dy: 0.05, s: 0.74 },
  ],
  3: [
    { dx: 0, dy: -0.18, s: 0.64 },
    { dx: -0.19, dy: 0.13, s: 0.64 },
    { dx: 0.19, dy: 0.13, s: 0.64 },
  ],
  4: [
    { dx: -0.18, dy: -0.18, s: 0.58 },
    { dx: 0.18, dy: -0.18, s: 0.58 },
    { dx: -0.18, dy: 0.18, s: 0.58 },
    { dx: 0.18, dy: 0.18, s: 0.58 },
  ],
};

function stackOffset(index: number, count: number) {
  if (count <= 4) return STACK[count][index];
  const a = (index / count) * Math.PI * 2;
  return { dx: Math.cos(a) * 0.24, dy: Math.sin(a) * 0.24, s: 0.5 };
}

const NAMES = ['first', 'second', 'third', 'fourth'];

export function Board(props: BoardProps) {
  const { tokens, playing, current, moves, moving, stepMs, rotation, safeSquares, preview, onPreview, onMove } = props;

  // Lay out every token, fanning out the ones that share a square.
  const placed = useMemo(() => {
    type Placed = { color: Color; token: number; progress: Progress; x: number; y: number; s: number };
    const groups = new Map<string, { color: Color; token: number; progress: Progress; x: number; y: number }[]>();
    const list: Placed[] = [];
    for (const color of playing) {
      tokens[color].forEach((progress, token) => {
        const p = pointOf(color, token, progress);
        const isMoving = moving?.color === color && moving.token === token;
        if (progress === YARD || progress >= HOME || isMoving) {
          list.push({ color, token, progress, x: p.x, y: p.y, s: progress >= HOME ? 0.62 : 1 });
          return;
        }
        const key = `${p.x},${p.y}`;
        const g = groups.get(key) ?? [];
        g.push({ color, token, progress, x: p.x, y: p.y });
        groups.set(key, g);
      });
    }
    for (const g of groups.values()) {
      g.forEach((t, i) => {
        const o = stackOffset(i, g.length);
        list.push({ ...t, x: t.x + o.dx, y: t.y + o.dy, s: o.s });
      });
    }
    // Moving token last, so it is drawn on top.
    return list.sort((a, b) => Number(moving?.color === a.color && moving.token === a.token) - Number(moving?.color === b.color && moving.token === b.token));
  }, [tokens, playing, moving]);

  const moveFor = (color: Color, token: number): Move | undefined => {
    if (color !== current) return undefined;
    const from = tokens[color][token];
    const m = moves.find((mv) => mv.from === from);
    return m ? { ...m, token } : undefined;
  };

  const target = preview ? pointOf(preview.color, preview.token, preview.to) : null;

  return (
    <svg className="board" viewBox="-0.2 -0.2 15.4 15.4" role="group" aria-label="Ludo board">
      <defs>
        {COLORS.map((c) => (
          <radialGradient key={c} id={`tok-${c}`} cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#fff" stopOpacity={0.85} />
            <stop offset="22%" stopColor={PALETTE[c].main} />
            <stop offset="100%" stopColor={PALETTE[c].dark} />
          </radialGradient>
        ))}
        <filter id="tok-shadow" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="0.07" stdDeviation="0.06" floodOpacity="0.45" />
        </filter>
      </defs>
      <g transform={`rotate(${rotation} 7.5 7.5)`}>
        <BoardBase playing={playing} current={current} safeSquares={safeSquares} />

        {target && preview && (
          <g className="target-marker" style={{ transform: `translate(${target.x}px, ${target.y}px)` }}>
            <circle r={0.44} />
          </g>
        )}

        {placed.map((t) => {
          const move = moveFor(t.color, t.token);
          const isMoving = moving?.color === t.color && moving.token === t.token;
          const label = `${PALETTE[t.color].label} ${NAMES[t.token]} token, ${describe(t.progress)}${move ? `. Move to ${describe(move.to)}` : ''}`;
          const act = () => move && onMove(move);
          const onKey = (e: KeyboardEvent) => {
            if (move && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              act();
            }
          };
          return (
            <g
              key={`${t.color}${t.token}`}
              className={`token ${move ? 'token-movable' : ''} ${isMoving ? 'token-moving' : ''}`}
              style={{ transform: `translate(${t.x}px, ${t.y}px) scale(${t.s})`, ['--step-ms' as string]: `${stepMs}ms` }}
              role={move ? 'button' : 'img'}
              tabIndex={move ? 0 : -1}
              aria-label={label}
              onClick={act}
              onKeyDown={onKey}
              onPointerEnter={() => move && onPreview(move)}
              onPointerLeave={() => move && onPreview(null)}
              onFocus={() => move && onPreview(move)}
              onBlur={() => move && onPreview(null)}
            >
              <g transform={`rotate(${-rotation})`}>
                {move && <circle r={0.5} className="token-halo" style={{ stroke: PALETTE[t.color].main }} />}
                <circle r={0.6} fill="transparent" />
                <g className="token-hop">
                  <ellipse cx={0} cy={0.22} rx={0.32} ry={0.13} className="token-shadow" />
                  <circle r={0.36} fill={`url(#tok-${t.color})`} stroke="#fff" strokeWidth={0.07} filter="url(#tok-shadow)" />
                  <circle r={0.17} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth={0.05} />
                  <circle r={0.08} cx={-0.1} cy={-0.12} fill="rgba(255,255,255,0.8)" />
                </g>
              </g>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

function describe(p: Progress): string {
  if (p === YARD) return 'in the yard';
  if (p >= HOME) return 'home';
  if (p > LAST_TRACK) return `${HOME - p} from home`;
  return `square ${p + 1} of the track`;
}
