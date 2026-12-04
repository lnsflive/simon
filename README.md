# Simon

Watch the lights and repeat the sequence. Each completed round adds one color.

A static browser game by Jaime Gonzalez, built with JavaScript, HTML, CSS and Web Audio. Play with touch, mouse, or keys **1–4**. The game keeps your personal best in this browser and includes a sound toggle. No account or backend is needed.

![Simon during round three](screenshots/02-player-input.png)

## Run locally

Use a current Node.js release.

```sh
npm run dev
```

Open `http://127.0.0.1:3188`. This serves the source files directly. There is no build step or package installation.

```sh
npm test
```

Tests cover round transitions, playback input rejection, completed-round scoring, mistakes and independent restart state.

For browser regression tests, install the development tools and Chromium once:

```sh
npm ci
npx playwright install chromium
npm run test:e2e
```

The browser suite plays real random rounds by observing the displayed lights, verifies scoring and saved bests, and tests restart during playback and between rounds. It also checks phone overflow, reduced motion and the sound control.

## How it works

`src/game.js` holds pure state transitions. `script.js` schedules the lights, handles input, and creates four distinct tones with Web Audio. Restarting cancels outstanding timers and sound. Leaving the tab resets the current run so players never return midway through a hidden sequence. The personal best is optional local storage; storage or audio restrictions do not block gameplay.

The board uses native buttons with labels and keyboard shortcuts. Reduced-motion mode removes decorative transitions while preserving the lights needed to play.

## Media

Owner-approved captures in `screenshots/` show real sequence playback, player input, a completed round, game over and phone gameplay. The portfolio imports optimized copies. Capture notes record the scenario and source revision. The original version is preserved in Git history and in the personal backup.
