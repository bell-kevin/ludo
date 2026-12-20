import type { BlockRule, Rules } from '../engine/types.ts';

interface Props {
  rules: Rules;
  onChange?: (rules: Rules) => void;
}

const BLOCK_LABELS: Record<BlockRule, string> = {
  barrier: 'Walls: can’t be passed or landed on',
  bounce: 'Bounce: landing on one sends you back',
  none: 'Off: pairs can be captured',
};

/** The house-rule switches, editable in setup and read-only during a game. */
export function RuleOptions({ rules, onChange }: Props) {
  const readOnly = !onChange;
  const set = <K extends keyof Rules>(key: K, value: Rules[K]) => onChange?.({ ...rules, [key]: value });

  const toggle = (key: keyof Rules, title: string, hint: string) => (
    <label className="switch-row">
      <span>
        <strong>{title}</strong>
        <small>{hint}</small>
      </span>
      <input type="checkbox" role="switch" checked={rules[key] as boolean} disabled={readOnly} onChange={(e) => set(key, e.target.checked as never)} />
    </label>
  );

  return (
    <div className="rule-options">
      <div className="field">
        <span className="field-label">Come out of the yard on</span>
        <div className="segmented" role="radiogroup" aria-label="Come out of the yard on">
          {(['six', 'one-or-six'] as const).map((v) => (
            <button key={v} role="radio" aria-checked={rules.enterOn === v} disabled={readOnly} className={rules.enterOn === v ? 'on' : ''} onClick={() => set('enterOn', v)}>
              {v === 'six' ? 'A 6 only' : 'A 1 or a 6'}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="field-label">Two of one colour on a square</span>
        <div className="segmented segmented-stack" role="radiogroup" aria-label="Two of one colour on a square">
          {(['barrier', 'bounce', 'none'] as const).map((v) => (
            <button key={v} role="radio" aria-checked={rules.blocks === v} disabled={readOnly} className={rules.blocks === v ? 'on' : ''} onClick={() => set('blocks', v)}>
              {BLOCK_LABELS[v]}
            </button>
          ))}
        </div>
      </div>
      {toggle('safeSquares', 'Safe squares', 'Nobody can be captured on a start square or a star.')}
      {toggle('bonusOnSix', 'Roll again on a 6', 'A 6 earns another roll.')}
      {toggle('threeSixesForfeit', 'Three 6s end the turn', 'A third 6 in a row is cancelled.')}
      {toggle('bonusOnCapture', 'Roll again after a capture', 'Sending a token home earns another roll.')}
      {toggle('bonusOnHome', 'Roll again on reaching home', 'Finishing a token earns another roll.')}
      {toggle('threeTriesToEnter', 'Three tries to come out', 'With nothing on the board, you get three rolls to come out.')}
      {toggle('playToTheEnd', 'Play for every place', 'Keep going after the winner until 2nd, 3rd and 4th are settled.')}
    </div>
  );
}
