# Agent setup guide

This guide gets the CrazyGames MCP server running in your coding agent. It takes about two minutes.

- [1. Install](#1-install)
- [2. Log in](#2-log-in)
- [3. Connect your agent](#3-connect-your-agent): [Claude Code](#claude-code) · [Claude Desktop](#claude-desktop) · [Cursor](#cursor) · [VS Code (Copilot)](#vs-code-github-copilot) · [Codex CLI](#openai-codex-cli) · [Windsurf](#windsurf) · [Gemini CLI](#gemini-cli) · [Cline](#cline) · [Other clients](#any-other-mcp-client)
- [4. Check it works](#4-check-it-works)
- [Environment variables](#environment-variables)
- [CI and headless use](#ci-and-headless-use)
- [Troubleshooting](#troubleshooting)

## 1. Install

You need **Node.js 20 or newer** (`node --version`).

**Recommended: a global install.** The agent starts the server instantly with no download on each start.

```bash
npm install -g github:thomastschinkel/crazygames-mcp
crazygames-mcp --version
```

Update later with the same command.

**Alternative: no install.** Use `npx` in the configs below, replacing `"command": "crazygames-mcp"` with:

```json
"command": "npx", "args": ["-y", "github:thomastschinkel/crazygames-mcp"]
```

The first start downloads the server, which can take a little while. Some clients time out on that first start: if yours does, restart it or use the global install.

**From source** (to hack on it):

```bash
git clone https://github.com/thomastschinkel/crazygames-mcp && cd crazygames-mcp && npm install && npm run build
# then use: "command": "node", "args": ["/absolute/path/to/crazygames-mcp/dist/index.js"]
```

## 2. Log in

Log in once. The login is shared by every agent on this machine.

```bash
crazygames-mcp login
```

This opens a login page in your browser. It runs only on your computer (`127.0.0.1`), so it also works when the command is run by an agent or through Claude Code's `!` prefix. If no browser opens, open the URL the command prints. Options: `--no-browser` and `--port=PORT`.

**Email + password accounts:** enter them on the page. The password is sent only to CrazyGames' login service and is never stored.

**"Sign in with Google" accounts:** follow the steps on the page:

1. Open <https://developer.crazygames.com> in your browser, logged in.
2. Open DevTools (F12 or Cmd+Opt+I) and the **Console** tab. Chrome may ask you to type `allow pasting` before it accepts pasted code.
3. Paste the snippet shown on the login page and press Enter. A dialog shows your refresh token: copy it.
4. Paste the token on the login page.

The refresh token is saved to `~/.config/crazygames-mcp/credentials.json` (mode `0600`). Check with `crazygames-mcp status`, remove with `crazygames-mcp logout`.

> You can also log in from inside your agent: ask it to *"log in to CrazyGames"*. It calls `cg_auth_status`, which explains the options, then `cg_login` or `cg_login_with_refresh_token`. Note that this puts your password or token into the chat.

## 3. Connect your agent

### Claude Code

```bash
claude mcp add crazygames -s user -- crazygames-mcp
```

`-s user` makes it available in every project. Use `-s project` to share it with your team through `.mcp.json` in the repo instead. Check with `claude mcp list`, or `/mcp` inside a session.

### Claude Desktop

Settings → Developer → Edit Config, or edit `claude_desktop_config.json` directly:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "crazygames": { "command": "crazygames-mcp" }
  }
}
```

Restart Claude Desktop. On macOS, if Claude cannot find `crazygames-mcp`, use the full path from `which crazygames-mcp`.

### Cursor

`~/.cursor/mcp.json` (all projects) or `.cursor/mcp.json` (one project):

```json
{
  "mcpServers": {
    "crazygames": { "command": "crazygames-mcp" }
  }
}
```

Then enable it under Cursor Settings → MCP.

### VS Code (GitHub Copilot)

`.vscode/mcp.json` in your project, or run **MCP: Add Server** from the command palette:

```json
{
  "servers": {
    "crazygames": { "type": "stdio", "command": "crazygames-mcp" }
  }
}
```

Use Copilot Chat in **Agent** mode to call the tools.

### OpenAI Codex CLI

`~/.codex/config.toml`:

```toml
[mcp_servers.crazygames]
command = "crazygames-mcp"
```

Or: `codex mcp add crazygames -- crazygames-mcp`

### Windsurf

`~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "crazygames": { "command": "crazygames-mcp" }
  }
}
```

### Gemini CLI

`~/.gemini/settings.json`:

```json
{
  "mcpServers": {
    "crazygames": { "command": "crazygames-mcp" }
  }
}
```

### Cline

Cline → MCP Servers → Configure → `cline_mcp_settings.json`:

```json
{
  "mcpServers": {
    "crazygames": { "command": "crazygames-mcp", "disabled": false }
  }
}
```

### Any other MCP client

It is a standard **stdio** MCP server: command `crazygames-mcp`, no arguments. Pass [environment variables](#environment-variables) through your client's `env` setting if needed.

## 4. Check it works

Ask your agent:

> Check my CrazyGames login and list my games.

It should call `cg_auth_status`, then `cg_list_games`. For a tour of what is possible:

> Read the CrazyGames workflow guide and summarize what you can do for me.

## Environment variables

All optional.

| Variable | Purpose |
|---|---|
| `CRAZYGAMES_EMAIL`, `CRAZYGAMES_PASSWORD` | Log in with these instead of the saved token (not saved to disk). |
| `CRAZYGAMES_REFRESH_TOKEN` | Log in with this refresh token instead of the saved one. |
| `CRAZYGAMES_ID_TOKEN` | Use an already-issued Firebase ID token as-is (valid ~1 hour, never refreshed). Mainly for tests. |
| `CRAZYGAMES_MCP_CONFIG_DIR` | Where to store the credentials (default `~/.config/crazygames-mcp`, or `$XDG_CONFIG_HOME/crazygames-mcp`). |
| `CRAZYGAMES_GRAPH_URL` | API base URL (default `https://graph.crazygames.com`). |

Example for a client that supports `env`:

```json
{
  "mcpServers": {
    "crazygames": {
      "command": "crazygames-mcp",
      "env": { "CRAZYGAMES_REFRESH_TOKEN": "…" }
    }
  }
}
```

Keep secrets out of config files you commit. Prefer the saved login, or your client's secret storage.

## CI and headless use

To ship builds from CI (for example after every tagged release), store a refresh token as a secret and run an agent, or call the server from a script with any MCP client:

```yaml
# GitHub Actions excerpt
- run: npm install -g github:thomastschinkel/crazygames-mcp
- run: claude -p "Upload ./dist as a new version of my CrazyGames game 'my-game' with note '${{ github.ref_name }}', and stop with the QA preview link for me" --allowedTools "mcp__crazygames__*"
  env:
    CRAZYGAMES_REFRESH_TOKEN: ${{ secrets.CRAZYGAMES_REFRESH_TOKEN }}
    ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
```

(Register the server for that runner first with `claude mcp add crazygames -- crazygames-mcp`.)

## Troubleshooting

| Problem | Fix |
|---|---|
| `Not logged in to CrazyGames` | Run `crazygames-mcp login`, or ask the agent to log in. |
| Console snippet: `copy is not defined` or nothing happens | Update to the latest version (`npm install -g github:thomastschinkel/crazygames-mcp`): the old snippet used DevTools' `copy()`, which Chrome removes before the snippet finishes. The new one shows the token in a dialog. |
| Chrome refuses to paste into the console | Type `allow pasting` in the console, press Enter, then paste again. |
| `INVALID_LOGIN_CREDENTIALS` | Wrong email or password, or the account signs in with Google: use the refresh-token option. |
| `Firebase token refresh failed` | The saved token was revoked (password change, sign-out everywhere). Log in again. |
| `CrazyGames API error: An error occurred` | The API hides details. Usually a wrong id (submission UUID vs numeric game id vs slug), a field the API rejects, or an action your account may not take yet. `cg_get_game` shows the current state. |
| `Could not read size of video` | Install `ffmpeg` (for `ffprobe`) or pass `width` and `height` to `cg_update_art`. |
| Client says the server failed to start | Run `crazygames-mcp --version` in a terminal. Use the full path to the binary if the client's PATH differs (common on macOS GUI apps). |
| Something in the portal is not covered | `cg_schema { search: "…" }` finds the API field and `cg_graphql` calls it. Please open an issue so it gets a proper tool. |
