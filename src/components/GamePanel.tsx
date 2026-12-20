import { Bot, Crown, User } from 'lucide-react';
import type { GameState } from '../engine/types.ts';
import { HOME, YARD } from '../engine/types.ts';
import { PALETTE } from '../lib/colors.ts';
import type { Tone } from '../lib/messages.ts';
import { Dice } from './Dice.tsx';

interface Props {
  game: GameState;
  dice: { value: number; color: string } | null;
  rolling: boolean;
  canRoll: boolean;
  canMove: boolean;
  moveCount: number;
  message: { text: string; tone: Tone; id: number } | null;
  onRoll: () => void;
}

const PLACE = ['1st', '2nd', '3rd', '4th'];

export function GamePanel({ game, dice, rolling, canRoll, canMove, moveCount, message, onRoll }: Props) {
  const player = game.players[game.current];
  const colour = PALETTE[player.color];
  const over = game.phase === 'over';

  let prompt: string;
  if (over) prompt = 'Game over';
  else if (player.kind === 'ai') prompt = rolling ? 'Rolling…' : 'Thinking…';
  else if (canRoll) prompt = 'Tap the die to roll';
  else if (canMove) prompt = moveCount > 1 ? 'Tap a glowing token to move it' : 'Tap the glowing token';
  else prompt = rolling ? 'Rolling…' : 'Moving…';

  // The last roll stays on the die; a resumed game shows the roll waiting to be used.
  const shownDice = rolling ? null : (dice?.value ?? game.dice ?? null);
  const diceColour = rolling ? colour.main : dice ? PALETTE[dice.color as keyof typeof PALETTE].main : colour.main;

  return (
    <div className="panel">
      <div className="turn" style={{ ['--turn' as string]: colour.main, ['--turn-light' as string]: colour.light }}>
        <div className="turn-info">
          <span className="turn-badge">{player.kind === 'ai' ? <Bot size={18} /> : <User size={18} />}</span>
          <div>
            <div className="turn-name">{over ? 'Final standings' : player.name}</div>
            <div className="turn-prompt" aria-live="polite">
              {prompt}
            </div>
          </div>
        </div>
        <button
          className={`dice-btn ${canRoll ? 'dice-ready' : ''}`}
          onClick={onRoll}
          disabled={!canRoll}
          aria-label={canRoll ? 'Roll the die (Space)' : shownDice ? `Die shows ${shownDice}` : 'Die'}
          style={{ ['--turn' as string]: colour.main }}
        >
          <Dice value={shownDice} rolling={rolling} color={diceColour} />
        </button>
      </div>

      <p key={message?.id} className={`status status-${message?.tone ?? 'info'}`} role="status" aria-live="polite">
        {message?.text ?? '\u00a0'}
      </p>

      <ol className="players">
        {game.players.map((p, i) => {
          const toks = game.tokens[p.color];
          const place = game.finished.indexOf(p.color);
          return (
            <li key={p.color} className={`player ${i === game.current && !over ? 'player-now' : ''}`} style={{ ['--pc' as string]: PALETTE[p.color].main }}>
              <span className="player-swatch" aria-hidden="true" />
              <span className="player-name">
                {p.name}
                {p.kind === 'ai' && <small> · {p.level}</small>}
              </span>
              <span className="player-tokens" aria-label={`${toks.filter((t) => t === HOME).length} home, ${toks.filter((t) => t === YARD).length} in the yard`}>
                {toks.map((t, k) => (
                  <span key={k} className={`pip-token ${t === HOME ? 'is-home' : t === YARD ? 'is-yard' : 'is-out'}`} />
                ))}
              </span>
              {place >= 0 && (
                <span className="player-place">
                  {place === 0 && <Crown size={14} />} {PLACE[place]}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
