# Simon

Watch the lights and repeat the sequence. Each completed round adds one color.

A static browser game by Jaime Gonzalez, built with JavaScript, HTML, CSS and Web Audio. Play with touch, mouse, or keys **1–4**. Guest play keeps a browser best and includes a sound toggle. On the hosted game, the shared Google account used by the other games saves completed-round high scores to Strapi and unlocks the leaderboard.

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

## Accounts and high scores

Open **Sign in** to use the existing Google account shared by the other games on `jaimegonzalezjr.com`. If you are already signed in there, Simon restores the session. Choose a public leaderboard name once, then start a game. Each completed round saves your best automatically. Guest runs stay local until you choose to post the completed result. The result screen offers Google sign-in, preserves that run through the callback for up to 15 minutes, and asks you to confirm posting under the displayed account. Choose a leaderboard name first if this is your first saved score. Older browser-best history is never uploaded automatically.

Your signed-in name/email and a direct Sign out control remain visible even if the score service fails. Public leaderboard rows show only the chosen player name, not account emails.

The shared account SDK controls the session key, Google flow and callback nonce. Simon uses the same provider and account session, without frontend secrets. Sign-out clears that shared browser session. Account changes invalidate an active run's score ownership; retries cannot attach a prior account's score to a new account.

The leaderboard is available to signed-in players. Backend updates enforce ownership and atomically keep the higher score across devices. These are casual client-reported scores. Opening account or leaderboard panels ends the current run, preserving completed scores and the browser best.

Local guest play works without a backend. The real Google callback is registered to the hosted game, so local account tests use synthetic SDK/API fixtures. Personal Google consent is an operator check.

## Favicon

`favicon.svg` is drawn from the four-color board. The repository also owns its ICO/PNG fallbacks and Apple touch icon. After installing browser test tools, regenerate them with `npm run icons`. Portfolio detail pages retain the portfolio's JG icon.

## How it works

`src/game.js` holds pure state transitions. `script.js` schedules the lights, handles input, and creates four distinct tones with Web Audio. Restarting cancels outstanding timers and sound. Leaving the tab resets the current run so players never return midway through a hidden sequence. The personal best is optional local storage; storage or audio restrictions do not block gameplay.

The board uses native buttons with labels and keyboard shortcuts. Reduced-motion mode removes decorative transitions while preserving the lights needed to play.

## Media

Owner-approved captures in `screenshots/` show real sequence playback, player input, a completed round, game over and phone gameplay. The portfolio imports optimized copies. Capture notes record the scenario and source revision. The original version is preserved in Git history and in the personal backup.

## Cover artwork

[Project cover artwork and provenance](docs/cover-art/README.md). Gameplay and application screenshots remain separate from the illustrated cover.
