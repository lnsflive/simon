---
name: Simon shared accounts and scores
overview: Add a board favicon and integrate the existing Google account broker and Strapi high-score system without a separate login.
isProject: true
todos:
  - id: inspect
    content: "Verify shared SDK, broker registration, scoring endpoints and deployment ownership"
    status: completed
  - id: favicon
    content: "Create project-owned icons from the four-color game board"
    status: completed
  - id: scores
    content: "Implement authenticated best-round scores and a leaderboard using existing account contracts"
    status: completed
  - id: verify
    content: "Test guest play, shared sessions, score ownership, errors and redirects"
    status: completed
  - id: deliver
    content: "Commit, deploy and verify the game and any necessary backend changes"
    status: pending
---

## Outcome

Simon 1.1.0 is deployed with project-owned board icons, shared Google accounts, saved best-round scores and an authenticated leaderboard. The backend addon and shared SDK fix are committed separately in the private backend. Five Node and ten browser tests passed in Simon CI; 27 backend account/ownership tests and actual Node14 SQLite/live API checks passed. Public source revision: 6148aa1. Backend source revision: 281bdca.

## Scope

Use the same Google provider and account session as the other games. Preserve guest play and the current game interface. Inspect the existing backend before introducing score routes. Do not trust client-supplied user IDs for score ownership. Never publish provider secrets or backend credentials to this public repository.

## Sources

Memory and Blackjack load the shared SDK from the public API host at /auth/client.v1.js and create a per-app client. The SDK initializes the shared session and mounts the Google account form. Simon now has an authenticated score collection with atomic best-round updates and an app-local Google callback.

## Current state

Board SVG, PNG/ICO fallbacks and Apple touch icon are generated. Five Node tests, ten browser tests, and 27 backend account/ownership tests pass. The backend controller also passed in-memory SQLite tests in its actual Node14 runtime. Review found and fixed a cross-tab account-load race and a shared SDK expired-session cleanup race; both have regressions. The additive API and SDK static fix are deployed. Frontend deployment and real API/browser smoke passed. The same temporary account session restored in Memory and Simon; a real played round saved, leaderboard/reload worked, and Simon logout cleared the Memory session. Google authorization reached accounts.google.com, without personal consent automation. API smoke verified cross-account denial, invalid inputs, concurrent maximum updates and disabled GraphQL. Temporary fixtures were removed.

## Decisions

Guest play remains available. A signed-in player chooses a public leaderboard name once. Only rounds from a run started under that same account can save. Opening account/leaderboard dialogs ends the current run rather than letting unseen playback continue. Concurrent score updates retain the maximum on the server. These remain casual client-reported scores. Real Google consent is not automated. Existing approved gameplay images are retained.
