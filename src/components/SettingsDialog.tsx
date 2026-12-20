import type { Rules } from '../engine/types.ts';
import type { Settings, Speed, ThemeChoice } from '../lib/settings.ts';
import { Dialog } from './Dialog.tsx';
import { RuleOptions } from './RuleOptions.tsx';

interface Props {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  onChange: (s: Settings) => void;
  rules: Rules | null;
}

export function SettingsDialog({ open, onClose, settings, onChange, rules }: Props) {
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => onChange({ ...settings, [key]: value });
  const toggle = (key: 'sound' | 'vibrate' | 'autoMove' | 'rotateBoard', title: string, hint: string) => (
    <label className="switch-row">
      <span>
        <strong>{title}</strong>
        <small>{hint}</small>
      </span>
      <input type="checkbox" role="switch" checked={settings[key]} onChange={(e) => set(key, e.target.checked)} />
    </label>
  );
  return (
    <Dialog title="Settings" open={open} onClose={onClose}>
      <div className="field">
        <span className="field-label">Game speed</span>
        <div className="segmented" role="radiogroup" aria-label="Game speed">
          {(['relaxed', 'normal', 'fast'] as Speed[]).map((v) => (
            <button key={v} role="radio" aria-checked={settings.speed === v} className={settings.speed === v ? 'on' : ''} onClick={() => set('speed', v)}>
              {v[0].toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="field-label">Theme</span>
        <div className="segmented" role="radiogroup" aria-label="Theme">
          {(['system', 'light', 'dark'] as ThemeChoice[]).map((v) => (
            <button key={v} role="radio" aria-checked={settings.theme === v} className={settings.theme === v ? 'on' : ''} onClick={() => set('theme', v)}>
              {v === 'system' ? 'Match device' : v[0].toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
      </div>
      {toggle('sound', 'Sound', 'Dice, steps, captures and fanfares.')}
      {toggle('vibrate', 'Vibrate on captures', 'On phones that support it.')}
      {toggle('autoMove', 'Move automatically', 'When a roll leaves only one possible move, make it for you.')}
      {toggle('rotateBoard', 'Turn the board to face me', 'Puts the first player’s yard at the bottom left.')}
      {rules && (
        <>
          <h3 className="sub-head">Rules in this game</h3>
          <p className="muted small">House rules are set when you start a new game.</p>
          <RuleOptions rules={rules} />
        </>
      )}
    </Dialog>
  );
}
