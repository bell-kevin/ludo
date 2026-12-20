import { useEffect, useMemo, useRef } from 'react';
import { Medal, RotateCcw, Settings2 } from 'lucide-react';
import type { GameState } from '../engine/types.ts';
import { PALETTE } from '../lib/colors.ts';
import { nameOf } from '../lib/messages.ts';
import { Dialog } from './Dialog.tsx';

interface Props {
  game: GameState;
  open: boolean;
  onClose: () => void;
  onAgain: () => void;
  onNew: () => void;
}

const PLACE = ['1st', '2nd', '3rd', '4th'];

export function GameOver({ game, open, onClose, onAgain, onNew }: Props) {
  const over = game.events.find((e) => e.type === 'game-over');
  const ranking = over && over.type === 'game-over' ? over.ranking : game.finished;
  const winner = ranking[0];
  const confetti = useMemo(() => [PALETTE[winner].main, PALETTE[winner].light, '#ffffff', '#ffd54a'], [winner]);
  return (
    <>
      {open && <Confetti colors={confetti} />}
      <Dialog
        title={`${nameOf(game, winner)} wins!`}
        open={open}
        onClose={onClose}
        footer={
          <>
            <button className="btn btn-ghost" onClick={onNew}>
              <Settings2 size={18} /> New setup
            </button>
            <button className="btn btn-primary" onClick={onAgain}>
              <RotateCcw size={18} /> Play again
            </button>
          </>
        }
      >
        <ol className="podium">
          {ranking.map((c, i) => (
            <li key={c} style={{ ['--pc' as string]: PALETTE[c].main }}>
              <span className="podium-place">{i === 0 ? <Medal size={20} /> : null}{PLACE[i]}</span>
              <span className="player-swatch" />
              <span className="podium-name">{nameOf(game, c)}</span>
              <span className="muted small">{game.captures[c]} {game.captures[c] === 1 ? 'capture' : 'captures'}</span>
            </li>
          ))}
        </ol>
      </Dialog>
    </>
  );
}

/** A short burst of confetti drawn on a canvas, skipped for people who prefer less motion. */
function Confetti({ colors }: { colors: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
    };
    resize();
    const pieces = Array.from({ length: 160 }, () => ({
      x: Math.random() * canvas.width,
      y: -Math.random() * canvas.height * 0.6,
      w: (6 + Math.random() * 6) * dpr,
      h: (8 + Math.random() * 8) * dpr,
      vy: (2 + Math.random() * 3) * dpr,
      vx: (Math.random() - 0.5) * 2 * dpr,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.2,
      c: colors[Math.floor(Math.random() * colors.length)],
    }));
    let frame = 0;
    let id = 0;
    const tick = () => {
      frame++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.globalAlpha = Math.max(0, 1 - frame / 260);
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
        ctx.restore();
      }
      if (frame < 260) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', resize);
    };
  }, [colors]);
  return <canvas ref={ref} className="confetti" aria-hidden="true" />;
}
