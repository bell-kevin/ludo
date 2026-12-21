import { useState } from 'react';
import { Bot, ChevronDown, Dices, Play, RotateCcw, User, Users, X } from 'lucide-react';
import type { AiLevel, Color } from '../engine/types.ts';
import { COLORS, DEFAULT_RULES } from '../engine/types.ts';
import { PALETTE } from '../lib/colors.ts';
import { validSetup } from '../lib/validateSave.ts';
import { load, save } from '../lib/storage.ts';
import type { Seat, Setup } from '../hooks/useGame.ts';
import { defaultName } from '../hooks/useGame.ts';
import { RuleOptions } from './RuleOptions.tsx';

const KEY = 'ludo:setup';

const seat = (color: Color, kind: Seat['kind'], level: AiLevel = 'normal'): Seat => ({ color, kind, name: '', level });

const PRESETS: { id: string; label: string; icon: typeof User; seats: Seat[] }[] = [
  { id: 'vs3', label: 'You vs 3 bots', icon: Bot, seats: [seat('red', 'human'), seat('green', 'ai'), seat('yellow', 'ai'), seat('blue', 'ai')] },
  { id: 'vs1', label: 'You vs 1 bot', icon: User, seats: [seat('red', 'human'), seat('green', 'off'), seat('yellow', 'ai'), seat('blue', 'off')] },
  { id: 'pass4', label: 'Pass and play, 4', icon: Users, seats: [seat('red', 'human'), seat('green', 'human'), seat('yellow', 'human'), seat('blue', 'human')] },
  { id: 'pass2', label: 'Pass and play, 2', icon: Users, seats: [seat('red', 'human'), seat('green', 'off'), seat('yellow', 'human'), seat('blue', 'off')] },
];

const DEFAULT_SETUP: Setup = { seats: PRESETS[0].seats, rules: DEFAULT_RULES, start: 'roll' };

interface Props {
  onStart: (setup: Setup) => void;
  onResume?: () => void;
  resumeLabel?: string;
}

export function SetupScreen({ onStart, onResume, resumeLabel }: Props) {
  const [setup, setSetup] = useState<Setup>(() => {
    const saved = load<Setup>(KEY, DEFAULT_SETUP);
    const setup = { ...saved, rules: { ...DEFAULT_RULES, ...saved.rules } };
    return validSetup(setup) ? setup : DEFAULT_SETUP;
  });
  const [showRules, setShowRules] = useState(false);

  const active = setup.seats.filter((s) => s.kind !== 'off').length;
  const update = (next: Setup) => {
    setSetup(next);
    save(KEY, next);
  };
  const updateSeat = (color: Color, patch: Partial<Seat>) =>
    update({ ...setup, seats: setup.seats.map((s) => (s.color === color ? { ...s, ...patch } : s)) });

  const start = () => {
    if (active < 2) return;
    save(KEY, setup);
    onStart(setup);
  };

  return (
    <div className="setup">
      <div className="setup-hero">
        <Logo />
        <h1>Ludo</h1>
        <p>The classic race game for 2 to 4 players. Play bots, or pass one device around.</p>
      </div>

      {onResume && (
        <button className="btn btn-primary btn-big resume" onClick={onResume}>
          <RotateCcw size={20} /> {resumeLabel ?? 'Resume game'}
        </button>
      )}

      <section className="card">
        <h2>Quick start</h2>
        <div className="presets">
          {PRESETS.map((p) => {
            const Icon = p.icon;
            return (
              <button key={p.id} className="preset" onClick={() => update({ ...setup, seats: p.seats.map((s) => ({ ...s })) })}>
                <Icon size={18} /> {p.label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="card">
        <h2>Players</h2>
        <ul className="seats">
          {COLORS.map((color) => {
            const s = setup.seats.find((x) => x.color === color) ?? seat(color, 'off');
            return (
              <li key={color} className={`seat ${s.kind === 'off' ? 'seat-off' : ''}`} style={{ ['--seat' as string]: PALETTE[color].main }}>
                <span className="seat-dot" aria-hidden="true" />
                <div className="seat-main">
                  <div className="segmented seat-kind" role="radiogroup" aria-label={`${PALETTE[color].label} seat`}>
                    {(['human', 'ai', 'off'] as const).map((k) => (
                      <button key={k} role="radio" aria-checked={s.kind === k} className={s.kind === k ? 'on' : ''} onClick={() => updateSeat(color, { kind: k })}>
                        {k === 'human' ? <User size={15} /> : k === 'ai' ? <Bot size={15} /> : <X size={15} />}
                        <span>{k === 'human' ? 'Player' : k === 'ai' ? 'Bot' : 'Empty'}</span>
                      </button>
                    ))}
                  </div>
                  {s.kind !== 'off' && (
                    <div className="seat-detail">
                      <input
                        aria-label={`${PALETTE[color].label} player's name`}
                        placeholder={defaultName(s)}
                        maxLength={16}
                        value={s.name}
                        onChange={(e) => updateSeat(color, { name: e.target.value })}
                      />
                      {s.kind === 'ai' && (
                        <select aria-label={`${PALETTE[color].label} bot's level`} value={s.level} onChange={(e) => updateSeat(color, { level: e.target.value as AiLevel })}>
                          <option value="easy">Easy</option>
                          <option value="normal">Normal</option>
                          <option value="hard">Hard</option>
                        </select>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {active < 2 && <p className="warn">Choose at least two players.</p>}

        <div className="field">
          <span className="field-label">Who goes first</span>
          <div className="segmented" role="radiogroup" aria-label="Who goes first">
            <button role="radio" aria-checked={setup.start === 'roll'} className={setup.start === 'roll' ? 'on' : ''} onClick={() => update({ ...setup, start: 'roll' })}>
              <Dices size={15} /> Highest roll
            </button>
            <button role="radio" aria-checked={setup.start === 'first'} className={setup.start === 'first' ? 'on' : ''} onClick={() => update({ ...setup, start: 'first' })}>
              First seat clockwise
            </button>
          </div>
        </div>
      </section>

      <section className="card">
        <button className="collapse-head" aria-expanded={showRules} onClick={() => setShowRules((v) => !v)}>
          <h2>House rules</h2>
          <span className="muted">{sameAsDefault(setup) ? 'Standard' : 'Custom'}</span>
          <ChevronDown size={20} className={showRules ? 'flip' : ''} />
        </button>
        {showRules && (
          <>
            <RuleOptions rules={setup.rules} onChange={(rules) => update({ ...setup, rules })} />
            <button className="btn btn-ghost" onClick={() => update({ ...setup, rules: DEFAULT_RULES })}>
              Back to standard rules
            </button>
          </>
        )}
      </section>

      <div className="setup-go">
        <button className="btn btn-primary btn-big" disabled={active < 2} onClick={start}>
          <Play size={20} /> Start game
        </button>
      </div>
    </div>
  );
}

function sameAsDefault(s: Setup): boolean {
  return JSON.stringify(s.rules) === JSON.stringify(DEFAULT_RULES);
}

export function Logo({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo">
      <rect x="2" y="2" width="28" height="28" rx="7" fill={PALETTE.red.main} />
      <rect x="34" y="2" width="28" height="28" rx="7" fill={PALETTE.green.main} />
      <rect x="2" y="34" width="28" height="28" rx="7" fill={PALETTE.blue.main} />
      <rect x="34" y="34" width="28" height="28" rx="7" fill={PALETTE.yellow.main} />
      <rect x="20" y="20" width="24" height="24" rx="6" fill="#fff" stroke="#0002" />
      <circle cx="27" cy="27" r="2.6" fill="#222" />
      <circle cx="37" cy="37" r="2.6" fill="#222" />
      <circle cx="32" cy="32" r="2.6" fill="#222" />
    </svg>
  );
}
