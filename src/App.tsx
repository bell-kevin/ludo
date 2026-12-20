import { useCallback, useEffect, useMemo, useState } from 'react';
import { CircleHelp, Home, Settings as SettingsIcon, Volume2, VolumeX } from 'lucide-react';
import { Board } from './components/Board.tsx';
import { Dialog } from './components/Dialog.tsx';
import { GameOver } from './components/GameOver.tsx';
import { GamePanel } from './components/GamePanel.tsx';
import { RulesDialog } from './components/RulesDialog.tsx';
import { SettingsDialog } from './components/SettingsDialog.tsx';
import { Logo, SetupScreen } from './components/SetupScreen.tsx';
import type { Color, Move } from './engine/types.ts';
import { DEFAULT_RULES } from './engine/types.ts';
import { loadSavedGame, useGame } from './hooks/useGame.ts';
import type { Settings } from './lib/settings.ts';
import { loadSettings, saveSettings, timing } from './lib/settings.ts';
import { setSoundEnabled } from './lib/sound.ts';
import { nameOf } from './lib/messages.ts';

/** Board turns that bring each colour's yard to the bottom left. */
const ROTATION: Record<Color, number> = { blue: 0, red: 270, green: 180, yellow: 90 };

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const g = useGame(settings);
  const [saved, setSaved] = useState(loadSavedGame);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [overDismissed, setOverDismissed] = useState(false);
  // A landing preview belongs to one moment of the game and lapses as soon as anything changes.
  const [previewAt, setPreviewAt] = useState<{ turn: number; move: Move } | null>(null);

  const changeSettings = useCallback((s: Settings) => {
    setSettings(s);
    saveSettings(s);
  }, []);

  // Theme and sound follow the settings.
  useEffect(() => {
    setSoundEnabled(settings.sound);
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#14161c' : '#f4efe4');
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [settings]);

  const { game, roll, move, humanCanRoll, humanCanMove, moves } = g;

  // Keyboard: Space or Enter rolls; 1 to 4 move the matching token.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!game || rulesOpen || settingsOpen || confirmLeave) return;
      const target = e.target as HTMLElement;
      if (target.closest('input, select, textarea')) return;
      // A focused button already answers Space and Enter itself.
      if ((e.key === ' ' || e.key === 'Enter') && humanCanRoll && !target.closest('button, [role="button"]')) {
        e.preventDefault();
        roll();
      } else if (humanCanMove && /^[1-4]$/.test(e.key)) {
        const token = Number(e.key) - 1;
        const color = game.players[game.current].color;
        const m = moves.find((mv) => mv.from === game.tokens[color][token]);
        if (m) move({ ...m, token });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game, humanCanRoll, humanCanMove, moves, roll, move, rulesOpen, settingsOpen, confirmLeave]);

  const rotation = useMemo(() => {
    if (!game || !settings.rotateBoard) return 0;
    const human = game.players.find((p) => p.kind === 'human');
    return human ? ROTATION[human.color] : 0;
  }, [game, settings.rotateBoard]);

  const startNew = () => {
    g.quit();
    setSaved(null);
    setOverDismissed(false);
    setConfirmLeave(false);
  };

  if (!game || !g.tokens) {
    return (
      <div className="app">
        <TopBar settings={settings} onSettings={() => setSettingsOpen(true)} onRules={() => setRulesOpen(true)} onSound={() => changeSettings({ ...settings, sound: !settings.sound })} />
        <main className="setup-wrap">
          <SetupScreen
            onStart={(setup) => {
              setOverDismissed(false);
              g.start(setup);
            }}
            onResume={saved ? () => g.resume(saved) : undefined}
            resumeLabel={saved ? `Resume game (${nameOf(saved.game, saved.game.players[saved.game.current].color)} to play)` : undefined}
          />
        </main>
        <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} rules={DEFAULT_RULES} />
        <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} settings={settings} onChange={changeSettings} rules={null} />
      </div>
    );
  }

  const over = game.phase === 'over';
  const current = game.players[game.current];
  const preview = previewAt && previewAt.turn === game.turn && humanCanMove ? previewAt.move : null;
  const setPreview = (m: Move | null) => setPreviewAt(m ? { turn: game.turn, move: m } : null);
  return (
    <div className="app">
      <TopBar
        settings={settings}
        onHome={() => (over ? startNew() : setConfirmLeave(true))}
        onSettings={() => setSettingsOpen(true)}
        onRules={() => setRulesOpen(true)}
        onSound={() => changeSettings({ ...settings, sound: !settings.sound })}
      />
      <main className="game">
        <div className="board-wrap">
          <Board
            tokens={g.tokens}
            playing={game.players.map((p) => p.color)}
            current={over ? null : current.color}
            moves={moves}
            moving={g.moving}
            stepMs={timing(settings.speed).step}
            rotation={rotation}
            safeSquares={game.rules.safeSquares}
            preview={preview}
            onPreview={setPreview}
            onMove={move}
          />
        </div>
        <GamePanel
          game={game}
          dice={g.dice}
          rolling={g.rolling}
          canRoll={humanCanRoll}
          canMove={humanCanMove}
          moveCount={moves.length}
          message={g.message}
          onRoll={roll}
        />
        {over && overDismissed && (
          <div className="over-actions">
            <button className="btn btn-primary" onClick={() => g.setup && (setOverDismissed(false), g.start(g.setup))}>
              Play again
            </button>
            <button className="btn btn-ghost" onClick={startNew}>
              New setup
            </button>
          </div>
        )}
      </main>

      {over && (
        <GameOver
          game={game}
          open={!overDismissed}
          onClose={() => setOverDismissed(true)}
          onAgain={() => g.setup && (setOverDismissed(false), g.start(g.setup))}
          onNew={startNew}
        />
      )}
      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} rules={game.rules} />
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} settings={settings} onChange={changeSettings} rules={game.rules} />
      <Dialog
        title="Leave this game?"
        open={confirmLeave}
        onClose={() => setConfirmLeave(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setConfirmLeave(false)}>
              Keep playing
            </button>
            <button className="btn btn-primary" onClick={startNew}>
              Leave and set up a new game
            </button>
          </>
        }
      >
        <p>This game will be lost. To come back to it later instead, just close the page: it saves as you play.</p>
      </Dialog>
    </div>
  );
}

function TopBar(props: { settings: Settings; onHome?: () => void; onSettings: () => void; onRules: () => void; onSound: () => void }) {
  const { settings, onHome, onSettings, onRules, onSound } = props;
  return (
    <header className="topbar">
      <div className="brand">
        <Logo size={30} />
        <span>Ludo</span>
      </div>
      <nav className="topbar-actions">
        {onHome && (
          <button className="icon-btn" onClick={onHome} aria-label="New game" title="New game">
            <Home size={20} />
          </button>
        )}
        <button className="icon-btn" onClick={onSound} aria-label={settings.sound ? 'Turn sound off' : 'Turn sound on'} aria-pressed={settings.sound} title="Sound">
          {settings.sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
        <button className="icon-btn" onClick={onRules} aria-label="How to play" title="How to play">
          <CircleHelp size={20} />
        </button>
        <button className="icon-btn" onClick={onSettings} aria-label="Settings" title="Settings">
          <SettingsIcon size={20} />
        </button>
      </nav>
    </header>
  );
}
