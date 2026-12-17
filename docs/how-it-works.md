# How it works

```mermaid
flowchart LR
  A[Coding agent] -- MCP stdio --> S[crazygames-mcp]
  S -- email/password or refresh token --> F[Firebase Auth<br/>identitytoolkit / securetoken]
  S -- GraphQL + Bearer ID token --> G[graph.crazygames.com]
  S -- presigned PUT --> ST[CrazyGames file storage]
```

## Authentication

The Developer Portal uses Firebase Authentication (project `crazygames-prod`). The server uses Firebase's REST API with the portal's public web API key:

- **Email + password**: `accounts:signInWithPassword`, which returns an ID token (1 hour) and a refresh token.
- **Google accounts**: Google sign-in needs a browser, so you copy the refresh token from a logged-in portal tab (Firebase keeps it in the `firebaseLocalStorageDb` IndexedDB database).
- **Refresh**: `securetoken.googleapis.com/v1/token` exchanges the refresh token for a fresh ID token 5 minutes before expiry.

Only the refresh token is stored (`~/.config/crazygames-mcp/credentials.json`, mode `0600`). Every API call sends `Authorization: Bearer <ID token>`, as the portal does.

## GraphQL operations

`graph.crazygames.com/graphql` serves the whole platform, including admin-only fields. This server sends only developer operations:

1. `npm run refresh-schema` downloads the public schema (introspection) and extracts the GraphQL documents (queries, mutations, fragments) from the currently deployed portal JavaScript into `schema/`.
2. `scripts/generate.mjs` picks the developer operations, resolves their fragments, adds the few operations the portal builds at runtime (feedback batch actions, leaderboard moderation, preferences), and **validates every document against the schema**. The build fails if any of them stops matching.
3. The result, `src/generated/operations.ts`, is what the tools send.

Requests therefore match what the dashboard sends, and a schema change on CrazyGames' side shows up as a build failure (see the weekly *Schema drift* workflow) instead of a confusing runtime error.

## Build uploads

The portal's upload protocol, which `cg_upload_build` follows:

1. `POST /upload/request-presigned-url` with `[{ path, name }]` for every file. The response gives a presigned URL, a content type and an encoding (`gzip`/`br` for precompressed Unity/Godot files) per file.
2. `PUT` each file to its URL with `Content-Type`, `Content-Encoding` and `If-None-Match: *`, six at a time.
3. `POST /upload/check-presigned-url-upload` with `{ filePath, uncompressedSize, presignedUrl }`. The uncompressed size of `.gz`/`.br` files is measured by decompressing them, as the portal does. The response is the `{ fileName, size, uploadId }` used in `gameFiles`.

A `.zip` is extracted to a temporary folder first. If the build sits in a single wrapper folder, the folder that contains `index.html` becomes the root, so paths come out as `index.html`, `Build/…` and so on. `.DS_Store`, `Thumbs.db`, `__MACOSX` and `.git` are skipped.

Covers and videos use the simpler multipart `POST /upload`. A video then goes through `videoThumbnailCreate`, which needs its width and height (read with `ffprobe` when available).

## Updating a submission

`developerSubmissionUpdate` replaces the submission and requires every field (files, platform flags, progress-save type, …). The portal rebuilds that input from the current submission and its newest build each time you save a form. `src/submission.ts` does the same: `cg_update_submission` fetches the submission, maps it to the input, applies your `changes`, and picks the form step (`baseInfo`/`details` for drafts, `fullEdit` once submitted). `dryRun: true` shows the merged input without sending it.

## Not covered by dedicated tools

The schema also exposes admin, copywriter and external-reviewer operations. Developer accounts cannot use them, so there are no tools for them. If the portal adds a developer feature before this project does, `cg_schema` and `cg_graphql` reach it right away.
