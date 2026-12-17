<div align="center">

# CrazyGames MCP

**Give your coding agent the CrazyGames Developer Portal.**
Publish web games, ship new builds, update covers, read analytics and revenue, handle player feedback and leaderboards, all from Claude Code, Cursor, Codex, VS Code, Windsurf or any MCP client.

[![CI](https://github.com/thomastschinkel/crazygames-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/thomastschinkel/crazygames-mcp/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Node 20+](https://img.shields.io/badge/node-%3E%3D20-339933)
![MCP](https://img.shields.io/badge/MCP-stdio-6842FF)

</div>

> [!NOTE]
> This is an **unofficial**, community-built project. It is not affiliated with or endorsed by CrazyGames. It talks to the same API that [developer.crazygames.com](https://developer.crazygames.com) uses, with your own account, and can do what you can do in the portal. Use it within the [CrazyGames terms](https://www.crazygames.com/terms-and-conditions).

```text
You: Build the game, upload it to CrazyGames as a new version and tell me how
     yesterday's players compared to last week.

Agent: npm run build ✓
       cg_update_submission { buildPath: "./dist" } → 37 files uploaded, new build 8f2c…
       → stops: "QA is yours: <preview link>"
You:   (play the preview, fill in the QA page, submit) done
Agent: cg_qa_preview → QA result is in, update in review
       cg_game_stats { period: YESTERDAY } vs LAST_7_DAYS → 4,210 players (+12%),
       avg playtime 9m 40s (top 20% benchmark: 11m), D1 retention 18.3% …
```

## What it can do

Everything in the Developer Portal dashboard, as **52 tools** ([full reference](docs/tools.md)):

| Dashboard area | Tools |
|---|---|
| **Games & submissions** | List games, read every field of a game (builds, QA, review feedback, status history), create a submission, edit info/category/tags/description/controls/platform flags/multiplayer, revenue-share form, QA preview link and QA status (QA itself is done by you in the portal), submit for review, release, restart Basic Launch, delete |
| **Builds** | Upload a build folder or `.zip` (Unity, Godot, Construct, GameMaker, Defold, Cocos, PlayCanvas, GDevelop, plain HTML5, …) straight from disk, or point to an iframe URL; discard draft builds |
| **Art** | Upload 16:9 / 2:3 / 1:1 covers and landscape/portrait gameplay videos, list art versions with feedback |
| **Artwork A/B tests** | Create, start, stop, inspect results (CTR, conversion, playtime per arm, by device and new/returning users), pick the winner |
| **Analytics** | All-games overview, per-game stats with CrazyGames benchmarks, daily charts, Basic Launch results, data freshness |
| **Revenue & payouts** | Monthly revenue per game, 7/30-day and all-time revenue, revenue-share agreements, Tipalti payout status and links |
| **Player feedback** | List and filter reports (with English translations, device, OS, screenshots), charts per type/OS/time and per 1,000 plays, mark read, archive, CSV export |
| **Leaderboards** | View scores, flagged scores and season stats, leaderboard options, cheat flagging, delete or approve flagged scores, reset a season |
| **Account** | Profile, public profile and socials, feedback/IAP support emails and verification, email and recap preferences |
| **Anything else** | `cg_schema` explores the API and `cg_graphql` runs any query, so nothing in the portal is out of reach |

## Quick start

**1. Install** (Node.js 20 or newer)

```bash
npm install -g github:thomastschinkel/crazygames-mcp
```

**2. Log in once** (stores a refresh token in `~/.config/crazygames-mcp/`, readable only by you)

```bash
crazygames-mcp login
```

It opens a local login page in your browser: log in with email + password, or, if you sign in to CrazyGames with Google, paste a refresh token. The page shows a one-line console snippet that gets it for you. You can also log in later from inside your agent with `cg_login`.

**3. Add it to your agent**

```bash
# Claude Code
claude mcp add crazygames -s user -- crazygames-mcp
```

<details>
<summary><b>Cursor, VS Code, Codex, Claude Desktop, Windsurf, Gemini CLI, Cline…</b></summary>

Most clients take this JSON (Cursor: `~/.cursor/mcp.json`, Claude Desktop: `claude_desktop_config.json`, Windsurf: `~/.codeium/windsurf/mcp_config.json`, Gemini CLI: `~/.gemini/settings.json`, Cline: MCP settings):

```json
{
  "mcpServers": {
    "crazygames": { "command": "crazygames-mcp" }
  }
}
```

VS Code (`.vscode/mcp.json`):

```json
{ "servers": { "crazygames": { "type": "stdio", "command": "crazygames-mcp" } } }
```

Codex CLI (`~/.codex/config.toml`):

```toml
[mcp_servers.crazygames]
command = "crazygames-mcp"
```

</details>

Full per-client instructions, the no-install `npx` variant, and CI setup are in the **[agent setup guide](docs/setup.md)**.

**4. Ask your agent**

- *"List my CrazyGames games and their status."*
- *"Upload ./build as a new version of my game, with the note 'Fixed audio on Safari'."*
- *"Which feedback types did players report most this week? Archive the duplicates."*
- *"Make new covers from ./art, start an A/B test against the current ones, and check it in a week."*
- *"How much did I earn last month per game?"*

More in [docs/workflows.md](docs/workflows.md).

## How it works

The Developer Portal is a web app on top of a GraphQL API (`graph.crazygames.com`) with Firebase Authentication. This server:

- **signs in the same way the portal does** (Firebase email/password or a refresh token from your browser) and refreshes the token on its own;
- **sends the portal's own GraphQL documents**, extracted from the portal's frontend and **validated against the live schema at build time**, so requests match what the dashboard sends;
- **uploads builds with the portal's protocol**: presigned storage URLs, gzip/Brotli-aware sizes, the confirmation step, and folders kept in place;
- **fills in full update inputs for you**: the API needs every field on each update, so `cg_update_submission` reads the current game and merges just your changes, as the portal form does.

Details: [docs/how-it-works.md](docs/how-it-works.md).

## Security

- Your password is never stored. Only the Firebase **refresh token** is saved, in `~/.config/crazygames-mcp/credentials.json` with mode `0600`. `crazygames-mcp logout` or `cg_logout` deletes it.
- The server talks only to `graph.crazygames.com`, CrazyGames' storage upload URLs and Google's Firebase auth endpoints.
- Tools that delete things (`cg_delete_submission`, `cg_delete_build`, `cg_reset_leaderboard_season`) are marked destructive and require `confirm: true`. Most clients ask you before running them.
- See [SECURITY.md](SECURITY.md) to report a problem.

## Development

```bash
git clone https://github.com/thomastschinkel/crazygames-mcp && cd crazygames-mcp
npm install && npm run build   # dist/ is committed: rebuild and commit it with your change
npm test             # MCP end-to-end tests: stdio client, mock portal API, live schema checks
npm run refresh-schema && npm run build   # pick up portal/API changes; fails if any operation no longer validates
npm run docs         # regenerate docs/tools.md
```

Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). "CrazyGames" is a trademark of its owner and is used here only to describe what this tool works with.
