// End-to-end tests: start the built server over stdio with the MCP SDK client.
// 1. Offline/public behaviour (tool list, auth status, guide, schema lookup).
// 2. The full publish flow against a local mock of graph.crazygames.com, checking the exact
//    requests the portal protocol expects (presigned build upload, update merge, art update).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync, gunzipSync } from 'node:zlib';
import AdmZip from 'adm-zip';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'cg-mcp-test-'));
const clients = [];

async function startMcp(env = {}) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [join(root, 'dist/index.js')],
    env: { PATH: process.env.PATH, HOME: tmp, CRAZYGAMES_MCP_CONFIG_DIR: join(tmp, 'config'), CRAZYGAMES_RETRY_MS: '0', ...env },
    stderr: 'pipe',
  });
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(transport);
  clients.push(client); // closed in after(), also when a test fails before its own close()
  return client;
}

const call = async (client, name, args = {}) => {
  const r = await client.callTool({ name, arguments: args });
  const text = r.content[0].text;
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { isError: !!r.isError, json, text };
};

after(async () => {
  await Promise.allSettled(clients.map((c) => c.close()));
  rmSync(tmp, { recursive: true, force: true });
});

test('lists all tools with descriptions and annotations', async () => {
  const client = await startMcp();
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name);
  assert.ok(tools.length >= 45, `expected many tools, got ${tools.length}`);
  for (const n of ['cg_login', 'cg_list_games', 'cg_create_submission', 'cg_update_submission', 'cg_update_art', 'cg_game_stats', 'cg_revenue', 'cg_list_feedback', 'cg_graphql', 'cg_schema']) {
    assert.ok(names.includes(n), `missing ${n}`);
  }
  for (const t of tools) {
    assert.ok(t.name.startsWith('cg_'), t.name);
    assert.ok(t.description && t.description.length > 20, `${t.name} needs a description`);
    assert.ok(t.annotations, `${t.name} needs annotations`);
  }
  assert.equal(tools.find((t) => t.name === 'cg_delete_submission').annotations.destructiveHint, true);
  await client.close();
});

test('reports logged out with login instructions, and auth-required tools fail cleanly', async () => {
  const client = await startMcp();
  const s = await call(client, 'cg_auth_status');
  assert.equal(s.json.loggedIn, false);
  assert.match(s.json.howToLogin.snippet, /firebaseLocalStorageDb/);
  const g = await call(client, 'cg_list_games');
  assert.equal(g.isError, true);
  assert.match(g.text, /Not logged in/);
  const guide = await call(client, 'cg_guide');
  assert.match(guide.text, /Publish a new game/);
  await client.close();
});

test('schema lookup works from the bundled snapshot when offline', async () => {
  const client = await startMcp({ CRAZYGAMES_GRAPH_URL: 'http://127.0.0.1:9' });
  const r = await call(client, 'cg_schema', { type: 'DeveloperSubmissionUpdateInput' });
  assert.match(r.text, /gameFiles: \[UploadedFileInput!\]!/);
  const s = await call(client, 'cg_schema', { search: 'feedback' });
  assert.ok(s.json.queries.some((q) => q.startsWith('gameFeedbacks(')));
  await client.close();
});

test('rejects a wrong password with a helpful message (live Firebase)', { skip: !!process.env.OFFLINE }, async () => {
  const client = await startMcp();
  const r = await call(client, 'cg_login', { email: 'nobody@example.invalid', password: 'wrong' });
  assert.equal(r.isError, true);
  assert.match(r.text, /INVALID_LOGIN_CREDENTIALS|login failed/);
  await client.close();
});

test('lists categories and tags without login (live API)', { skip: !!process.env.OFFLINE }, async () => {
  const client = await startMcp();
  const r = await call(client, 'cg_list_categories_and_tags');
  assert.equal(r.isError, false, r.text);
  assert.ok(r.json.tags.length > 50 && r.json.categories.length > 5);
  await client.close();
});

// ---------------- mock graph.crazygames.com ----------------

let mock;
const seen = { graphql: [], puts: {}, checks: [], uploads: [], auth: new Set() };
/** Paths whose next PUT the mock storage drops (simulates a network error), and how often. */
const failPuts = new Map();
const SUB_ID = '11111111-2222-3333-4444-555555555555';
let subOverrides = {};

function fakeSubmission(overrides = {}) {
  return {
    id: SUB_ID,
    slug: 'test-game',
    gameName: 'Test Game',
    gameStatus: 'FULL_LAUNCH',
    isFullLaunch: true,
    status: 'APPROVED',
    categoryId: 'cat-1',
    tagIds: ['tag-1', 'tag-2'],
    description: 'old description',
    controls: 'WASD',
    multiplayerOptions: { __typename: 'MultiplayerOptions', isMultiplayer: false },
    game: { id: 42, rawLeaderboardOptions: null, leaderboardGuide: [{ locale: 'en_US', text: 'Beat the high score' }] },
    gameBuilds: [
      {
        id: 'build-old',
        createdAt: '2026-01-01T00:00:00Z',
        loaderType: 'html5',
        loaderConfigJson: '{}',
        totalFileSize: 1234567,
        fullscreen: 'SUPPORTED',
        iosFriendly: true,
        androidFriendly: true,
        mobileOrientation: 'LANDSCAPE',
        chromebookFriendly: true,
        hasIap: false,
        hasLeaderboard: true,
        allowEmbed: true,
        platformAudioMuteSupported: true,
        apsConfig: { progressType: 'SDKPS' },
        files: [{ uploadFileId: 'u-old', fileName: 'index.html', size: 10, publicUrl: 'x' }],
      },
    ],
    artworkVersions: [
      {
        id: 'art-1',
        isVariant: false,
        createdAt: '2026-01-01T00:00:00Z',
        covers: {
          cover16x9: { path: 'old16.png', uploadId: 'c16', size: 5 },
          cover2x3: { path: 'old23.png', uploadId: 'c23', size: 5 },
          cover1x1: { path: 'old11.png', uploadId: 'c11', size: 5 },
        },
        videos: null,
      },
    ],
    ...overrides,
  };
}

before(async () => {
  mock = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    const url = new URL(req.url, 'http://x');
    if (req.headers.authorization) seen.auth.add(req.headers.authorization);
    const json = (o) => {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(o));
    };
    if (url.pathname === '/graphql') {
      const q = JSON.parse(body.toString());
      seen.graphql.push(q);
      switch (q.operationName ?? q.query.match(/^\s*(?:query|mutation)\s+(\w+)/)?.[1]) {
        case 'developerSubmissionCreate':
          return json({ data: { developerSubmissionCreate: { ...fakeSubmission({ status: 'DRAFT', gameStatus: 'SUBMISSION' }), id: 'new-sub' } } });
        case 'GetMySubmission':
          return json({ data: { me: { id: 'dev', submission: fakeSubmission(subOverrides) } } });
        case 'developerSubmissionUpdate':
          return json({ data: { developerSubmissionUpdate: fakeSubmission({ hasPendingBuildUpdate: true }) } });
        case 'developerSubmissionAddQAResultAndNote':
          return json({ data: { developerSubmissionAddQAResultAndNote: { id: SUB_ID, status: 'IN_REVIEW' } } });
        case 'GetMySubmissions':
          return json({
            data: {
              me: {
                submissions: [
                  { id: SUB_ID, slug: 'test-game', landscapeCover: { path: 'test-game_16x9/cover.png' } },
                  { id: 'draft', slug: 'draft-game', landscapeCover: { temporaryUrl: 'temporary-download/' + 'x'.repeat(300) + '/cover.png' } },
                ],
              },
            },
          });
        case 'GetGameBusiness':
          // The real API refuses the agreements for developers and nulls the game with one error per field.
          if (q.query.includes('revenueShareAgreements'))
            return json({ data: { game: null }, errors: Array.from({ length: 4 }, (_, i) => ({ message: 'An error occurred.', path: ['game', 'revenueShareAgreements', i, 'endsOn'] })) });
          return json({ data: { game: { id: 42, slug: 'test-game', playsThisWeek: 1000 } } });
        case 'DeveloperSubmissionUpdateArt':
          return json({ data: { developerSubmissionUpdateArt: { id: SUB_ID, hasPendingArtUpdate: true } } });
        default:
          return json({ errors: [{ message: `mock: unhandled ${q.operationName}` }] });
      }
    }
    if (url.pathname === '/upload/request-presigned-url') {
      const files = JSON.parse(body.toString());
      return json(
        files.map((f) => ({
          presignedUrl: `http://127.0.0.1:${mock.address().port}/s3/${f.path}`,
          type: f.path.endsWith('.html') ? 'text/html' : 'application/octet-stream',
          encoding: f.path.endsWith('.gz') ? 'gzip' : undefined,
        })),
      );
    }
    if (url.pathname.startsWith('/s3/') && req.method === 'PUT') {
      const key = url.pathname.slice(4);
      if (failPuts.get(key) > 0) {
        failPuts.set(key, failPuts.get(key) - 1);
        return req.socket.destroy(); // the client sees 'fetch failed'
      }
      assert.equal(req.headers['if-none-match'], '*');
      assert.equal(req.headers.authorization, undefined, 'presigned PUT must not carry the Firebase token');
      seen.puts[url.pathname.slice(4)] = { body, headers: req.headers };
      res.writeHead(200);
      return res.end();
    }
    if (url.pathname === '/upload/check-presigned-url-upload') {
      const c = JSON.parse(body.toString());
      seen.checks.push(c);
      return json({ fileName: c.filePath, size: seen.puts[c.filePath].body.length, uploadId: `up-${c.filePath}` });
    }
    if (url.pathname === '/upload' && req.method === 'POST') {
      seen.uploads.push(url.searchParams.get('fileName'));
      return json([{ uploadId: `img-${url.searchParams.get('fileName')}`, path: url.searchParams.get('fileName'), size: body.length }]);
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((r) => mock.listen(0, '127.0.0.1', r));
});

after(() => mock?.close());

const mockEnv = () => ({ CRAZYGAMES_GRAPH_URL: `http://127.0.0.1:${mock.address().port}`, CRAZYGAMES_ID_TOKEN: 'header.eyJ1c2VyX2lkIjoiZGV2In0.sig' });

test('create submission uploads a zipped build through presigned URLs', async () => {
  const data = Buffer.from('x'.repeat(5000));
  const zip = new AdmZip();
  zip.addFile('MyGame/index.html', Buffer.from('<html></html>'));
  zip.addFile('MyGame/Build/game.data.gz', gzipSync(data));
  zip.addFile('MyGame/assets/sprite.png', Buffer.from([1, 2, 3]));
  zip.addFile('__MACOSX/junk', Buffer.from('junk'));
  const zipPath = join(tmp, 'build.zip');
  zip.writeZip(zipPath);

  const client = await startMcp(mockEnv());
  const r = await call(client, 'cg_create_submission', {
    gameName: 'Test Game',
    gameLoaderType: 'html5',
    buildPath: zipPath,
    isIOSFriendly: true,
    orientation: 'LANDSCAPE',
    progressSaveType: 'SDKPS',
  });
  assert.equal(r.isError, false, r.text);
  assert.equal(r.json.id, 'new-sub');

  assert.deepEqual(Object.keys(seen.puts).sort(), ['Build/game.data.gz', 'assets/sprite.png', 'index.html']);
  assert.equal(seen.puts['Build/game.data.gz'].headers['content-encoding'], 'gzip');
  assert.equal(gunzipSync(seen.puts['Build/game.data.gz'].body).length, 5000);
  const gzCheck = seen.checks.find((c) => c.filePath === 'Build/game.data.gz');
  assert.equal(gzCheck.uncompressedSize, 5000);
  assert.ok([...seen.auth].every((a) => a === `Bearer ${mockEnv().CRAZYGAMES_ID_TOKEN}`));

  const create = seen.graphql.find((q) => q.operationName === 'developerSubmissionCreate');
  const input = create.variables.input;
  assert.equal(input.gameName, 'Test Game');
  assert.equal(input.orientation, 'LANDSCAPE');
  assert.deepEqual(input.apsDetail, { progressType: 'SDKPS' });
  assert.deepEqual(
    input.gameFiles.map((f) => f.path).sort(),
    ['Build/game.data.gz', 'assets/sprite.png', 'index.html'],
  );
  assert.ok(input.gameFiles.every((f) => f.uploadId && typeof f.size === 'number'));
  await client.close();
});

test('update submission merges partial changes into the full required input', async () => {
  seen.graphql.length = 0;
  const client = await startMcp(mockEnv());
  const r = await call(client, 'cg_update_submission', { submissionId: SUB_ID, changes: { description: 'new description' } });
  assert.equal(r.isError, false, r.text);
  const input = seen.graphql.find((q) => q.operationName === 'developerSubmissionUpdate').variables.input;
  assert.equal(input.id, SUB_ID);
  assert.equal(input.description, 'new description');
  assert.equal(input.controls, 'WASD');
  assert.equal(input.gameName, 'Test Game');
  assert.equal(input.gameLoaderType, 'html5');
  assert.equal(input.updateStep, 'fullEdit');
  assert.equal(input.isIOSFriendly, true);
  assert.equal(input.orientation, 'LANDSCAPE');
  assert.equal(input.leaderboardGuide, 'Beat the high score');
  assert.equal(input.allowEmbed, true);
  assert.deepEqual(input.apsDetail, { progressType: 'SDKPS' });
  assert.deepEqual(input.gameFiles, [{ path: 'index.html', size: 10, uploadId: 'u-old' }]);
  assert.deepEqual(input.multiplayerOptions, { isMultiplayer: false });

  const bad = await call(client, 'cg_update_submission', { submissionId: SUB_ID, changes: { notAField: 1 } });
  assert.equal(bad.isError, true);
  assert.match(bad.text, /Unknown field/);
  await client.close();
});

test('update art replaces only the covers given', async () => {
  seen.graphql.length = 0;
  const img = join(tmp, 'cover-landscape.png');
  writeFileSync(img, Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const client = await startMcp(mockEnv());
  const r = await call(client, 'cg_update_art', { submissionId: SUB_ID, covers: { '16x9': img } });
  assert.equal(r.isError, false, r.text);
  const input = seen.graphql.find((q) => q.operationName === 'DeveloperSubmissionUpdateArt').variables.input;
  const bySize = Object.fromEntries(input.gameCovers.map((c) => [c.size, c.uploadedFile.uploadId]));
  assert.deepEqual(bySize, { '16x9': 'img-cover-landscape.png', '2x3': 'c23', '1x1': 'c11' });
  assert.ok(seen.uploads.includes('cover-landscape.png'));
  await client.close();
});

test('qa preview link points at the latest build with the QA tool on, and tells the agent to stop', async () => {
  const client = await startMcp(mockEnv());
  const r = await call(client, 'cg_qa_preview', { submissionId: SUB_ID });
  assert.equal(r.isError, false, r.text);
  const u = new URL(r.json.qaPreviewUrl);
  assert.equal(u.origin + u.pathname, `https://www.crazygames.com/preview/${SUB_ID}`);
  assert.equal(u.searchParams.get('gameBuildId'), 'build-old');
  assert.equal(u.searchParams.get('qaTool'), 'true');
  assert.equal(u.searchParams.get('role'), 'developer');
  assert.equal(r.json.hasQaResult, false);
  assert.match(r.json.next, /^STOP HERE/);
  assert.ok(r.json.forThePerson.length >= 3);
  await client.close();
});

test('qa preview reports the QA result the person submitted', async () => {
  const build = fakeSubmission().gameBuilds[0];
  subOverrides = { gameBuilds: [{ ...build, qaResult: { detectedSDKFunctionality: ['gameplayStart', 'requestMidgameAd'] }, updateNotes: 'New level 12' }] };
  try {
    const client = await startMcp(mockEnv());
    const r = await call(client, 'cg_qa_preview', { submissionId: SUB_ID });
    assert.equal(r.isError, false, r.text);
    assert.equal(r.json.hasQaResult, true);
    assert.deepEqual(r.json.detectedSDKFunctionality, ['gameplayStart', 'requestMidgameAd']);
    assert.equal(r.json.updateNotes, 'New level 12');
    assert.doesNotMatch(r.json.next, /STOP/);
    await client.close();
  } finally {
    subOverrides = {};
  }
});

test('a new build makes the agent stop for the person to do QA', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cg-build-'));
  writeFileSync(join(dir, 'index.html'), '<html></html>');
  const client = await startMcp(mockEnv());
  const r = await call(client, 'cg_update_submission', { submissionId: SUB_ID, buildPath: dir });
  assert.equal(r.isError, false, r.text);
  assert.match(r.json.next, /^STOP HERE/);
  assert.equal(new URL(r.json.qaPreviewUrl).searchParams.get('qaTool'), 'true');
  const info = await call(client, 'cg_update_submission', { submissionId: SUB_ID, changes: { description: 'x' } });
  assert.equal(info.json.next, undefined, 'a text change needs no QA');
  assert.equal(info.json.qaPreviewUrl, undefined);
  await client.close();
});

test('no tool writes QA results: checklist is read-only, submit and raw GraphQL refuse', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cg-qa-'));
  writeFileSync(join(dir, 'index.html'), '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script><script src="game.js"></script>');
  writeFileSync(
    join(dir, 'game.js'),
    'const sdk=window.CrazyGames.SDK;await sdk.init();sdk.game.gameplayStart();sdk.ad.requestAd("midgame",cb);sdk.data.setItem("lvl",2);sdk.game.addSettingsChangeListener(f);sdk.game.gameplayStop();',
  );
  const client = await startMcp(mockEnv());
  const { tools } = await client.listTools();
  assert.ok(!tools.some((t) => t.name === 'cg_add_qa_result'));
  assert.equal(tools.find((t) => t.name === 'cg_qa_checklist').annotations.readOnlyHint, true);

  seen.graphql.length = 0;
  const c = await call(client, 'cg_qa_checklist', { submissionId: SUB_ID, buildPath: dir });
  assert.equal(c.isError, false, c.text);
  assert.deepEqual(c.json.triggerInPreview, ['audioChanged', 'gameplayStart', 'gameplayStop', 'requestMidgameAd', 'setItem']);
  const keys = c.json.personAnswers.map((k) => k.key);
  for (const k of ['firstGameplayStart', 'gameplayChecks', 'noExternalAds', 'adsPlacedCorrectly', 'adBlockSupported', 'landsUserInGameplay']) assert.ok(keys.includes(k), k);
  assert.ok(!keys.includes('IAPWorksCorrectly'), 'no IAP checks for a game without IAP');
  assert.ok(!keys.includes('friendInvitationFlows'), 'no multiplayer checks for a single-player game');
  assert.equal(c.json.adScenarioRequired, true);
  assert.ok(seen.graphql.every((q) => q.operationName === 'GetMySubmission'), 'checklist only reads');

  const submit = await call(client, 'cg_submit_for_approval', { submissionId: SUB_ID });
  assert.equal(submit.isError, true);
  assert.match(submit.text, /no QA result/);

  const raw = await call(client, 'cg_graphql', { query: 'mutation($input: DeveloperSubmissionAddQAResultAndNoteInput!) { developerSubmissionAddQAResultAndNote(input: $input) { id } }', variables: { input: {} } });
  assert.equal(raw.isError, true);
  assert.match(raw.text, /cannot be written/);
  assert.ok(!seen.graphql.some((q) => /mutation[\s\S]*AddQAResult/i.test(q.query ?? '')), 'no QA mutation reached the API');
  await client.close();
});

test('upload retries a file whose transfer drops, and names a file that keeps failing', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cg-retry-'));
  writeFileSync(join(dir, 'index.html'), '<html></html>');
  writeFileSync(join(dir, 'music.mp3'), Buffer.alloc(2048, 7));
  const client = await startMcp(mockEnv());

  failPuts.set('music.mp3', 2);
  const ok = await call(client, 'cg_upload_build', { buildPath: dir });
  assert.equal(ok.isError, false, ok.text);
  assert.deepEqual(ok.json.gameFiles.map((f) => f.path).sort(), ['index.html', 'music.mp3']);

  failPuts.set('music.mp3', 99);
  const bad = await call(client, 'cg_upload_build', { buildPath: dir });
  failPuts.clear();
  assert.equal(bad.isError, true);
  assert.match(bad.text, /1 of 2 files could not be uploaded/);
  assert.match(bad.text, /music\.mp3 \(0\.0 MB\) failed after 4 attempts: fetch failed/);
  await client.close();
});

test('get game returns the newest builds only, by default 3', async () => {
  const build = fakeSubmission().gameBuilds[0];
  subOverrides = { gameBuilds: Array.from({ length: 5 }, (_, i) => ({ ...build, id: `b${i}`, createdAt: `2026-01-0${i + 1}T00:00:00Z` })) };
  try {
    const client = await startMcp(mockEnv());
    const r = await call(client, 'cg_get_game', { submissionId: SUB_ID, sections: ['builds'] });
    assert.deepEqual(r.json.gameBuilds.map((b) => b.id), ['b4', 'b3', 'b2']);
    assert.equal(r.json.buildsTotal, 5);
    const all = await call(client, 'cg_get_game', { submissionId: SUB_ID, buildLimit: 10 });
    assert.equal(all.json.gameBuilds.length, 5);
    await client.close();
  } finally {
    subOverrides = {};
  }
});

test('game business still answers when the API refuses the agreements', async () => {
  const client = await startMcp(mockEnv());
  const r = await call(client, 'cg_get_game_business', { gameId: 42 });
  assert.equal(r.isError, false, r.text);
  assert.equal(r.json.playsThisWeek, 1000);
  assert.deepEqual(r.json.unavailable, ['game.revenueShareAgreements']);
  // the raw tool shows repeated errors once, with the fields they hit
  const raw = await call(client, 'cg_graphql', { query: 'query GetGameBusiness { game(id: 42) { revenueShareAgreements { endsOn } } }' });
  assert.equal(raw.isError, true);
  assert.match(raw.text, /An error occurred\. \(x4\) at game\.revenueShareAgreements\.endsOn/);
  await client.close();
});

test('list games leaves out the long signed links of covers in review', async () => {
  const client = await startMcp(mockEnv());
  const r = await call(client, 'cg_list_games');
  assert.equal(r.isError, false, r.text);
  assert.deepEqual(r.json[0].landscapeCover, { path: 'test-game_16x9/cover.png' });
  assert.equal(r.json[1].landscapeCover, 'pending review (no public path yet)');
  assert.ok(!r.text.includes('temporary-download'));
  await client.close();
});

test('auth status tells which version runs, matching package.json', async () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const client = await startMcp();
  const s = await call(client, 'cg_auth_status');
  assert.equal(s.json.server.version, pkg.version);
  assert.equal(s.json.server.installedVersion, pkg.version);
  assert.equal(s.json.server.restartNeeded, undefined);
  await client.close();
});