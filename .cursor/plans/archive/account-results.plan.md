---
name: Account identity and result posting
overview: Fix custom-role score access, expose signed-in identity and sign-out, and let guests sign in to post their completed run.
isProject: true
todos:
  - id: api
    content: "Reproduce custom-role denial and grant owned score actions to nonpublic account roles"
    status: completed
  - id: identity
    content: "Render identity independently of score loading and expose sign-out"
    status: completed
  - id: results
    content: "Offer Google sign-in and explicit posting of a guest result across the callback"
    status: completed
  - id: verify
    content: "Test role coverage, API failures, signed-in identity and result recovery"
    status: completed
  - id: deploy
    content: "Review, deploy and verify live behavior without changing unrelated app work"
    status: completed
---

## Outcome

Source 2e2e644 is live. Identity/name/email and direct sign-out are visible independently of scores. The score role matrix matches Memory, including the custom role. A guest result survives the real Google authorization handoff; the return/name-creation/posting path passed against the real API using a temporary native custom-role session. Provider consent was not automated. Six Node and 15 browser tests passed in CI, and live API owner isolation passed. Test users and scores were removed.

## Evidence

Live role permissions grant Simon actions only to the default authenticated role. The custom account role has users/me but no Simon permissions. The frontend commits user identity only after a successful profile read and therefore displays a signed-out state if scores fail. The previous native smoke used only default-role fixtures.

## Scope

Preserve account ownership checks and public denial. Do not change users' roles or unrelated applications' permissions. Guest result posting must be explicit, preserve only the just-completed run across the app-local Google callback, and never silently attach another account's active run to a newly signed-in account.

## Current state

The live Simon role matrix now matches Memory for the custom role. A shared permission helper prevents future addon installs from reverting to default-role-only access. Six Node tests, 13 browser tests and the in-memory permission matrix test pass. Independent review requested a denied-storage boot regression and strict custom-role smoke configuration; both fixes are complete and re-reviewed. All 15 browser and six Node tests pass. Simon 1.2.0 is deployed and the native custom-role smoke passed. No Google provider or user role changes are needed.
