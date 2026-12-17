# Contributing

Thanks for helping. Bug reports, missing portal features and fixes are all welcome.

## Setup

```bash
git clone https://github.com/thomastschinkel/crazygames-mcp && cd crazygames-mcp
npm install
npm run build      # dist/ is committed so installs from GitHub need no build step
npm test
```

`npm test` runs the built server over stdio with the MCP SDK client: offline checks, a mock of the portal API that verifies the exact requests (upload protocol, update merge, art update), and two small live checks against public endpoints (set `OFFLINE=1` to skip those).

## Project layout

| Path | What |
|---|---|
| `src/index.ts` | Entry point: MCP stdio server, plus `login` / `logout` / `status` CLI commands |
| `src/tools.ts` | All tool definitions |
| `src/auth.ts` | Firebase login, token refresh, credential storage |
| `src/client.ts` | GraphQL client |
| `src/upload.ts` | Build (presigned) and single-file uploads |
| `src/submission.ts` | Rebuilds the full update input from a submission |
| `src/schema.ts` | `cg_schema` lookups (live, with the bundled snapshot as fallback) |
| `scripts/generate.mjs` | Builds and validates `src/generated/operations.ts` |
| `scripts/refresh-schema.mjs` | Re-downloads the API schema and the portal's GraphQL documents |
| `schema/` | Schema snapshot and extracted portal documents |

## Adding a tool

1. Find the operation: `npm run refresh-schema`, then search `schema/portal-documents.json` for the portal's own document. Prefer it over writing selection sets by hand.
2. Add it to `PORTAL_OPERATIONS` in `scripts/generate.mjs` (or to `EXTRA_OPERATIONS` if the portal has none). `npm run build` validates it.
3. Register the tool in `src/tools.ts`: a clear description that says when to use it, `READ` / `WRITE` / `DESTRUCTIVE` annotations, and `confirm: z.literal(true)` on anything irreversible.
4. Add it to a group in `scripts/gen-tool-docs.mjs`, run `npm run build && npm run docs`, commit the updated `dist/` and `docs/tools.md`, and add a test if it does more than pass arguments through.

## Rules

- Developer operations only. Never add admin, copywriter or reviewer operations.
- Never log or return tokens or passwords.
- Keep tool output compact: agents pay for every token.
- Use your own test account when trying changes against the real API. Do not create junk submissions on accounts you do not own.

## Releasing

Update `CHANGELOG.md` and the version in `package.json` and `src/index.ts`, then tag `vX.Y.Z`.
