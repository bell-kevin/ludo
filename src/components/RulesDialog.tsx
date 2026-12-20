import type { Rules } from '../engine/types.ts';
import { Dialog } from './Dialog.tsx';

interface Props {
  open: boolean;
  onClose: () => void;
  rules: Rules;
}

/** How to play, written for the rules this game is using. */
export function RulesDialog({ open, onClose, rules }: Props) {
  const enter = rules.enterOn === 'six' ? 'a 6' : 'a 1 or a 6';
  return (
    <Dialog title="How to play Ludo" open={open} onClose={onClose} wide>
      <div className="prose">
        <h3>The goal</h3>
        <p>Race all four of your tokens once around the board, up your own coloured home column and into the centre. The first player with all four home wins.</p>

        <h3>Coming out</h3>
        <p>
          Every token starts in its yard. You need {enter} to bring one out onto your start square, the coloured square with the arrow.
          {rules.threeTriesToEnter && ' When none of your tokens are out, you get three rolls to manage it.'}
        </p>

        <h3>Taking a turn</h3>
        <ul>
          <li>Roll the die, then move one token forward that many squares, clockwise. You choose which token.</li>
          <li>If any token can move, you must move one. If none can, your turn passes.</li>
          {rules.bonusOnSix && <li>A 6 earns another roll, and you can use a 6 to bring a token out or to move one already out.</li>}
          {rules.threeSixesForfeit && <li>Three 6s in a row: the third one is cancelled and your turn ends.</li>}
        </ul>

        <h3>Capturing</h3>
        <p>
          Land exactly on a square with an opponent’s single token and it goes back to its yard; they need {enter} to bring it out again.
          {rules.bonusOnCapture && ' A capture earns you another roll.'}
        </p>

        {rules.safeSquares && (
          <>
            <h3>Safe squares</h3>
            <p>The four start squares and the four star squares are safe: tokens of different colours can share them and nobody is captured there.</p>
          </>
        )}

        <h3>Blocks</h3>
        {rules.blocks === 'barrier' && <p>Two or more of your tokens on one square make a block. Opponents can’t land on it or move past it, and it can’t be captured. Your own tokens pass it freely.</p>}
        {rules.blocks === 'bounce' && <p>Two or more of your tokens on one square make a block. An opponent who lands on it is sent back to their own yard instead. Opponents may move past it.</p>}
        {rules.blocks === 'none' && <p>Tokens of one colour can share a square, but they get no protection: an opponent landing there captures all of them.</p>}

        <h3>Getting home</h3>
        <p>
          After going almost all the way round, a token turns off into its own home column, where opponents can never go. You need the exact number to reach the centre; a roll that would overshoot can’t be used for that token.
          {rules.bonusOnHome && ' Getting a token home earns another roll.'}
        </p>

        <h3>Winning</h3>
        <p>{rules.playToTheEnd ? 'The first player with all four tokens home wins. The others keep playing for 2nd and 3rd place.' : 'The first player with all four tokens home wins and the game ends there.'}</p>

        <h3>Controls</h3>
        <ul>
          <li>Tap or click the die to roll, then tap a glowing token to move it. Hovering or focusing a token shows where it would land.</li>
          <li>On a keyboard: Space or Enter rolls, 1 to 4 moves your first to fourth token, and Tab moves between tokens.</li>
          <li>The game saves as you play, so you can close the page and pick up where you left off.</li>
        </ul>

        <h3>House rules</h3>
        <p>Ludo is played many ways around the world. You can change these rules when you start a new game: coming out on a 1 or a 6, three tries to come out, how blocks work, safe squares, the bonus rolls, and whether to keep playing after the winner.</p>
      </div>
    </Dialog>
  );
}
