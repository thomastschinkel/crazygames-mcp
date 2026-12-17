# Security policy

## Reporting a vulnerability

Please do **not** open a public issue for security problems. Use GitHub's private vulnerability reporting instead (**Security → Report a vulnerability** on this repository). You will get a reply within a few days.

If the problem is in CrazyGames' own platform rather than in this project, report it to CrazyGames directly.

## How credentials are handled

- Passwords are sent only to Firebase Authentication (`identitytoolkit.googleapis.com`) and are never written to disk or logs.
- The Firebase refresh token is stored in `~/.config/crazygames-mcp/credentials.json` (or `$CRAZYGAMES_MCP_CONFIG_DIR`). The folder is created with mode `0700` and the file with `0600`. `crazygames-mcp logout` deletes it.
- ID tokens are kept in memory only and are sent only to `graph.crazygames.com`. Presigned storage uploads carry no token.
- Treat a refresh token like a password: anyone who has it can act on your developer account until you change your password.
