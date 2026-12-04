---
name: Simon game refresh
overview: Repair sequence timing and input handling, improve the responsive game interface, and capture several real gameplay states.
isProject: true
todos:
  - id: game
    content: "Replace overlapping timers and implicit game state with tested round transitions"
    status: completed
  - id: interface
    content: "Create a responsive dark game interface with keyboard controls, score and sound"
    status: completed
  - id: verify
    content: "Play through multiple rounds, failures and restarts on desktop and mobile"
    status: completed
  - id: media
    content: "Capture game-only screenshots of several actual gameplay states"
    status: completed
  - id: approve-media
    content: "Obtain owner review before storing final screenshots or publishing the game"
    status: completed
---

## Outcome

The refreshed static game, source repository and six approved original captures are published. The portfolio imports five distinct gameplay views. Four model tests and two browser tests pass, including real random rounds and timer cancellation. Original source is preserved in Git history and a pre-deployment backup.

## Scope

The user prioritized Simon before the wider portfolio audit. Preserve the original game in Git history and on the backup. Improve the game locally before publication. The game remains a static HTML/CSS/JavaScript application that needs no build. Captures must show only the game, without surrounding white page space, and include actual gameplay rather than only the title screen.

## Evidence

Original source schedules playback without cancelling older timers. Pad handlers accept clicks during playback or before starting. Score increments per correct press instead of completed rounds. Interactive elements are divs without keyboard support. The original deployed game was played and its source inspected before editing.

## Media review gate

Owner must review captures before they enter screenshots/ or the portfolio. Exploratory captures with white wrappers are rejected. New captures show only the dark Simon game interface, with playback, player input, round completion, game over and phone gameplay. No images are published or imported.

## Verification

Four Node model tests and two Playwright browser tests pass. An independent source review found no blocking defects. Captures are generated, but their import/publication requires owner approval. The public source is published at https://github.com/lnsflive/simon and the legacy game deployment is refreshed. The production game loads and starts with no browser errors.

## Owner approval

The owner approved all current captures on 2026-12-03. Six original PNGs and capture notes are stored in screenshots/. Five distinct gameplay views will be imported into the portfolio. Publication now proceeds under the existing project/source-link and deployment request.
