# Changelog

## 0.1.2 (2026-12-17)

- QA without clicking through the portal: you play the `cg_qa_preview` link and approve; `cg_add_qa_result` then fills the whole QA checklist and the update notes. It mirrors the portal's checklist (which checks apply to this game), derives automatic checks from the build's size and a scan of the local build for CrazyGames SDK calls, and checks the answers. `dryRun` lists what needs answering. Saving requires `previewApproved: true`.

## 0.1.1 (2026-12-17)

- Fix: the browser console snippet for Google accounts failed with `copy is not defined` (Chrome removes DevTools' `copy()` once a snippet awaits). It now shows the token in a dialog, checks it runs on developer.crazygames.com, also reads local/session storage, and no longer creates an empty database when you are not logged in.
- `crazygames-mcp login` now opens a local login page instead of asking in the terminal, so it works when run by an agent or through Claude Code's `!` prefix.
- New `cg_qa_preview`: the link to CrazyGames' QA preview for a build. `cg_add_qa_result` is now marked advanced and requires update notes of 5 to 2000 characters, as the portal does.
- Docs: how the QA preview works.

## 0.1.0 (2026-12-17)

First release.

- 51 tools covering the CrazyGames Developer Portal: games and submissions, build uploads (folder or zip), covers and videos, revenue-share form, QA, review, release and Basic Launch, analytics with benchmarks, revenue and payouts, artwork A/B tests, player feedback, leaderboards (scores, seasons, moderation), profile and email settings.
- Login with email + password or a browser refresh token (Google accounts); `crazygames-mcp login` CLI.
- GraphQL operations taken from the portal's own frontend and validated against the live schema at build time.
- `cg_schema` and `cg_graphql` for anything not covered by a dedicated tool.
