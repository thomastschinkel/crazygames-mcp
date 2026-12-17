# Changelog

## 0.1.0 (2026-12-17)

First release.

- 51 tools covering the CrazyGames Developer Portal: games and submissions, build uploads (folder or zip), covers and videos, revenue-share form, QA, review, release and Basic Launch, analytics with benchmarks, revenue and payouts, artwork A/B tests, player feedback, leaderboards (scores, seasons, moderation), profile and email settings.
- Login with email + password or a browser refresh token (Google accounts); `crazygames-mcp login` CLI.
- GraphQL operations taken from the portal's own frontend and validated against the live schema at build time.
- `cg_schema` and `cg_graphql` for anything not covered by a dedicated tool.
