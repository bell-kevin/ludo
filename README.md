<a name="readme-top"></a>

# Ludo

Play it here: <https://bell-kevin.github.io/ludo/>

The classic race game for 2 to 4 players, in your browser on a phone, tablet or computer. Play against bots, pass one device around, or mix the two. Nothing to install, no account, no ads, and the whole thing is free and open source.

![The board in light mode](screenshots/board-light.png)

![The board in dark mode](screenshots/board-dark.png)

## What's in it

- **The full rules,** with the common house rules as options (see below).
- **Bots at three levels.** Easy mostly moves at random. Normal weighs captures, safety and progress with a little randomness. Hard plays every move on its merits and also weighs how exposed all its tokens are and whether a move earns another roll.
- **Pass and play** for up to four people on one device, in any mix with bots.
- **Made for every screen.** On a phone held upright the board fills the width with the die and players below it. On a tablet or computer held sideways the controls sit beside the board. The board turns so your yard is at the bottom left.
- **Animated and tactile.** Tokens hop square by square, captured tokens fly home, the die tumbles in 3D, movable tokens glow, and hovering a token shows where it would land. Sound effects, vibration on captures, and confetti for the winner.
- **Saves as you play,** so closing the tab doesn't lose your game.
- **Light and dark themes,** keyboard play, screen reader labels, and reduced motion when your device asks for it.
- **Installable:** add it to your home screen and it opens full screen like an app.

## How to play

1. **Goal:** race all four of your tokens once around the board, up your own coloured home column and into the centre.
2. **Coming out:** every token starts in its yard. Roll a 6 to bring one out onto your start square (the coloured square with the arrow).
3. **Moving:** roll, then move one token that many squares clockwise. If any token can move, you must move one. A 6 earns another roll, but a third 6 in a row is cancelled and your turn ends.
4. **Capturing:** land exactly on an opponent's single token and it goes back to its yard. You get another roll.
5. **Safe squares:** the four start squares and the four stars. Nobody is captured there.
6. **Blocks:** two or more of your tokens on one square make a wall that opponents can't pass or land on.
7. **Home:** after almost a full lap, a token turns into its own home column, where opponents can't follow. You need the exact roll to reach the centre, and getting there earns another roll.
8. **Winning:** the first player with all four tokens home wins. The others keep playing for 2nd and 3rd.

The in-game help sheet (the question mark) explains the rules as they're set for the game you're playing.

### House rules

Ludo is played many ways, so these can be changed when you set up a game:

| Option | Standard | Alternatives |
| --- | --- | --- |
| Come out of the yard on | A 6 only | A 1 or a 6 |
| Two of one colour on a square | A wall that can't be passed or landed on | Bounce: an opponent who lands on it goes back to their yard; or off: pairs can be captured |
| Safe squares (starts and stars) | On | Off |
| Roll again on a 6 | On | Off |
| Three 6s in a row end the turn | On | Off |
| Roll again after a capture | On | Off |
| Roll again on reaching home | On | Off |
| Three tries to come out when nothing is on the board | Off | On |
| Keep playing for every place after the winner | On | Off: the game ends with the first winner |

The rules follow the standard game as described on [Wikipedia's Ludo page](https://en.wikipedia.org/wiki/Ludo), and the options cover the most common regional and house variations listed there.

## Controls

- **Touch or mouse:** tap the die to roll, then tap a glowing token.
- **Keyboard:** Space or Enter rolls, 1 to 4 moves your first to fourth token, and Tab moves between tokens.

## Running it yourself

You need Node.js 22 or newer.

```bash
npm ci          # install exactly what package-lock.json lists
npm run dev     # start a local server with live reload
npm test        # run the rules and bot tests
npm run build   # type check, then build the site into dist/
```

Every pull request runs the lint, type check, tests and build. Every push to `main` runs the tests and the build, then deploys the site to GitHub Pages.

### How the code is laid out

- `src/engine`: the rules, with no browser code. `rules.ts` holds the turn logic, `board.ts` the board's geometry, and `ai.ts` the bots. Every function returns a new game state, so the game, the bots and the tests all share one set of rules.
- `src/hooks/useGame.ts`: runs a game in the browser: rolling, animating moves, bot turns, sounds and saving.
- `src/components`: the board, die, side panel, setup screen and dialogs.
- `tests`: the rules and bot tests, run with Node's built-in test runner.

Built with React, TypeScript, Vite and Tailwind CSS.

## License

Copyright (C) 2026 Kevin Bell. Free software under the [GNU Affero General Public License v3.0](LICENSE): you may use, study, share and change it, and if you run a changed version for others, you share your changes under the same license.

--------------------------------------------------------------------------------------------------------------------------
== We're Using GitHub Under Protest ==

This project is currently hosted on GitHub.  This is not ideal; GitHub is a
proprietary, trade-secret system that is not Free and Open Source Software
(FOSS).  We are deeply concerned about using a proprietary system like GitHub
to develop our FOSS project. I have a [website](https://bell-kevin.github.io/) where the
project contributors are actively discussing how we can move away from GitHub
in the long term.  We urge you to read about the [Give up GitHub](https://GiveUpGitHub.org) campaign 
from [the Software Freedom Conservancy](https://sfconservancy.org) to understand some of the reasons why GitHub is not 
a good place to host FOSS projects.

If you are a contributor who personally has already quit using GitHub, please
email me at **bellKevin@pm.me** for how to send us contributions without
using GitHub directly.

Any use of this project's code by GitHub Copilot, past or present, is done
without our permission.  We do not consent to GitHub's use of this project's
code in Copilot.

![Logo of the GiveUpGitHub campaign](https://sfconservancy.org/img/GiveUpGitHub.png)

<p align="right">(<a href="#readme-top">back to top</a>)</p>
