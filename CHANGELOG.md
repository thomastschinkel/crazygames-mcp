# Changelog

## 0.1.3 (2026-12-17)

- QA is done by a person, never by the agent. After a new build (`cg_update_submission` with `buildPath` or `gameFiles`, `cg_create_submission`) the result tells the agent to stop and hand over `qaPreviewUrl`; the person plays the build in the portal's QA preview, fills in the QA page and submits it there. Only the preview records which SDK calls really run.
- Removed `cg_add_qa_result`: no tool writes QA results any more, and `cg_graphql` refuses QA mutations.
- New read-only `cg_qa_checklist`: the checks the portal will ask for this game and the SDK calls found in the build, so the agent can tell the person what to trigger and draft update notes for them.
- `cg_qa_preview` also reports whether the build's QA result is in (with what the QA tool detected), so the agent knows when to continue.
- `cg_submit_for_approval` refuses while the latest build has no QA result.
- Uploads retry: each file's transfer and confirmation is retried up to 4 times with growing pauses (network errors, 5xx, 429), 4 files at a time. A file that keeps failing is named with its size and the real cause (`fetch failed (ECONNRESET)` instead of a bare `fetch failed`), and the game is left unchanged. Before, one dropped connection failed the whole upload with a bare `fetch failed`.
- `cg_get_game` returns the newest 3 builds by default (`buildLimit` for more, `buildsTotal` says how many exist): a live game with 30 builds returned over 500,000 characters.
- `cg_get_game_business` no longer fails as a whole when the API refuses the revenue-share agreements: it answers without them and lists them in `unavailable`.
- Repeated API errors are shown once with a count and the fields they hit (`An error occurred. (x19) at game.revenueShareAgreements.endsOn`).
- `cg_auth_status` shows the running server version, the installed one, and `restartNeeded` when they differ (the client keeps the old process until it reconnects).
- `cg_list_games` no longer returns the long signed download links of covers still in review.
- `npm run build` works on Windows (no `chmod`), and `npm test` exits even when a test fails mid-way (`--test-force-exit`, clients closed in `after`).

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
