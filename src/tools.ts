import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { REFRESH_TOKEN_SNIPPET } from './auth.js';
import { applicableChecks, scanBuildForSdk, type QaCtx } from './qa.js';
import { CrazyGamesClient, erroredFields, GraphQLRequestError } from './client.js';
import { COVER_SIZES, LOADER_TYPES, PORTAL_URL, PREVIEW_BASE } from './config.js';
import { OPERATIONS, type OperationKey } from './generated/operations.js';
import { GUIDE } from './guide.js';
import { describeType, searchSchema } from './schema.js';
import { buildUpdateInput, currentCovers, currentVideos, latestBuild } from './submission.js';
import { uploadBuild, uploadSingleFile, type UploadedFileInput } from './upload.js';
import { serverInfo } from './version.js';

type Json = Record<string, unknown>;
const execFileP = promisify(execFile);

// ---------- helpers ----------

/** Drops nulls, empty arrays and __typename so results cost fewer tokens. */
function prune(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(prune);
  if (v && typeof v === 'object') {
    const out: Json = {};
    for (const [k, val] of Object.entries(v)) {
      if (k === '__typename' || val === null || val === undefined) continue;
      if (Array.isArray(val) && val.length === 0) continue;
      out[k] = prune(val);
    }
    return out;
  }
  return v;
}

type ToolResult = { [key: string]: unknown; content: Array<{ type: 'text'; text: string }>; isError?: boolean };

function ok(data: unknown): ToolResult {
  return { content: [{ type: 'text' as const, text: typeof data === 'string' ? data : JSON.stringify(prune(data), null, 1) }] };
}

function fail(e: unknown): ToolResult {
  return { isError: true, content: [{ type: 'text' as const, text: e instanceof Error ? e.message : String(e) }] };
}

function inputsDoc(key: OperationKey, typeName: string): string {
  const sig = (OPERATIONS[key].inputs as Record<string, string>)[typeName];
  return sig ? `${typeName} ${sig}` : typeName;
}

const READ = { readOnlyHint: true, openWorldHint: true } as const;
const WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: true } as const;
const DESTRUCTIVE = { readOnlyHint: false, destructiveHint: true, openWorldHint: true } as const;

const anyObject = z.record(z.any());
const gameId = z.number().int().describe('Numeric game id (submission.game.id, or the id in cg_list_games / cg_games_overview_stats)');
const submissionId = z.string().describe('Submission UUID (the id from cg_list_games)');
const slug = z.string().describe('Game slug, e.g. "my-cool-game" (from cg_list_games)');
const dateRange = z
  .object({ from: z.string().describe('YYYY-MM-DD'), until: z.string().describe('YYYY-MM-DD') })
  .describe('Custom date range; required when period is CUSTOM');
const feedbackFilter = z
  .object({
    feedbackType: z
      .enum(['NO_LOAD', 'CONTROLS_NOT_WORKING', 'BUGS_CRASHES', 'PROGRESS_LOST', 'INAPPROPRIATE', 'INGAME_PURCHASE_ISSUE', 'SUGGESTION', 'OTHER'])
      .optional(),
    dateFrom: z.string().optional().describe('YYYY-MM-DD'),
    dateUntil: z.string().optional().describe('YYYY-MM-DD'),
    isRead: z.boolean().optional(),
    isArchived: z.boolean().optional(),
    browser: z.string().optional(),
    device: z.string().optional(),
    os: z.string().optional(),
  })
  .default({});

async function probeVideo(path: string): Promise<{ width: number; height: number } | null> {
  try {
    const { stdout } = await execFileP('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', path]);
    const s = JSON.parse(stdout).streams?.[0];
    return s?.width && s?.height ? { width: s.width, height: s.height } : null;
  } catch {
    return null;
  }
}

// ---------- registration ----------

export function registerTools(server: McpServer, client: CrazyGamesClient) {
  const tool = <S extends z.ZodRawShape>(
    name: string,
    title: string,
    description: string,
    shape: S,
    annotations: Json,
    handler: (args: z.objectOutputType<S, z.ZodTypeAny>) => Promise<unknown>,
  ) => {
    // The SDK's generic callback type does not resolve through this wrapper's generic shape; the runtime contract is the same.
    const register = server.registerTool.bind(server) as unknown as (n: string, c: object, cb: (args: any) => Promise<ToolResult>) => void;
    register(name, { title, description, inputSchema: shape, annotations }, async (args: any): Promise<ToolResult> => {
      try {
        return ok(await handler(args));
      } catch (e) {
        return fail(e);
      }
    });
  };

  async function getSubmission(id: string) {
    const data = await client.op('mySubmission', { id });
    return data.me.submission;
  }

  /** The portal's QA preview for a build: the real CrazyGames page with the QA tool, which records SDK calls at runtime. */
  function qaPreviewUrl(submissionId: string, gameBuildId: string) {
    const url = new URL(`${PREVIEW_BASE}/${submissionId}`);
    url.searchParams.set('gameBuildId', gameBuildId);
    url.searchParams.set('qaTool', 'true');
    url.searchParams.set('role', 'developer');
    return url.toString();
  }

  /**
   * QA belongs to the person: only the portal's QA preview measures what the build really does (ads, saves, scores...).
   * No tool here writes a QA result, so after a new build the agent stops and hands over the link.
   */
  const QA_STOP =
    'STOP HERE. A person must do the QA step for this build in the portal: give them qaPreviewUrl and end your turn. ' +
    'They play the build in the QA preview, trigger what the game uses (ads, saving, leaderboard, invites, mute), fill in the QA page after Continue (checklist, update notes, ad scenario) and submit it there. ' +
    'You cannot fill in or submit the QA result yourself, and must not try (not with cg_graphql either). ' +
    'Continue only after the person tells you they are done; then check with cg_qa_preview that hasQaResult is true.';

  const PERSON_STEPS = [
    'Open qaPreviewUrl in a browser where you are logged in to the CrazyGames Developer Portal.',
    'Play until gameplay starts, then trigger everything the game uses so the QA tool detects it: a midgame ad, a rewarded ad, saving and reloading, a leaderboard score, invites/multiplayer, mute. Check mobile too if the game is mobile friendly.',
    'Press Continue, answer the QA checklist, enter the update notes (and ad scenario if the game shows ads) and submit.',
    'Tell the agent you are done (or what is wrong).',
  ];

  // ===== Account & auth =====

  tool(
    'cg_auth_status',
    'Auth status',
    'Shows whether this server is logged in to the CrazyGames Developer Portal and as whom, plus how to log in, and which server version runs (restartNeeded when a newer one is installed).',
    {},
    READ,
    async () => {
      const status = await client.auth.status();
      return {
        ...status,
        server: serverInfo(),
        howToLogin: status.loggedIn
          ? undefined
          : {
              easiest: 'Run `crazygames-mcp login` in a terminal: it opens a local login page for email + password or Google accounts.',
              emailPassword: 'cg_login { email, password } (accounts that sign in with email and password)',
              googleAccount: `cg_login_with_refresh_token { refreshToken }. To get the token: open ${PORTAL_URL} logged in, open DevTools > Console (Chrome may ask you to type "allow pasting" first), paste this snippet; a dialog shows the token to copy:`,
              snippet: REFRESH_TOKEN_SNIPPET,
              env: 'Or set CRAZYGAMES_EMAIL + CRAZYGAMES_PASSWORD, or CRAZYGAMES_REFRESH_TOKEN, in the MCP server environment.',
            },
      };
    },
  );

  tool(
    'cg_login',
    'Log in (email + password)',
    'Logs in to the CrazyGames Developer Portal with email and password and saves a refresh token locally (~/.config/crazygames-mcp, mode 0600) so later sessions stay logged in. Accounts that use "Sign in with Google" must use cg_login_with_refresh_token.',
    { email: z.string(), password: z.string() },
    WRITE,
    async ({ email, password }) => {
      const s = await client.auth.loginWithPassword(email, password);
      return { loggedIn: true, email: s.email, uid: s.uid };
    },
  );

  tool(
    'cg_login_with_refresh_token',
    'Log in (refresh token)',
    'Logs in with a Firebase refresh token copied from a logged-in browser session on developer.crazygames.com (works for Google sign-in). cg_auth_status gives the console snippet that copies it.',
    { refreshToken: z.string() },
    WRITE,
    async ({ refreshToken }) => {
      const s = await client.auth.loginWithRefreshToken(refreshToken);
      return { loggedIn: true, email: s.email, uid: s.uid };
    },
  );

  tool('cg_logout', 'Log out', 'Forgets the saved CrazyGames login on this machine.', {}, WRITE, async () => {
    await client.auth.logout();
    return { loggedIn: false };
  });

  tool(
    'cg_guide',
    'Workflow guide',
    'How the Developer Portal works and the order of tools for common jobs: publish a new game, ship an update, change covers, read stats, handle feedback. Read this first if unsure.',
    {},
    READ,
    async () => GUIDE,
  );

  // ===== Profile =====

  tool(
    'cg_get_profile',
    'Get developer profile',
    'Developer account: name, emails (feedback / IAP support, with verification state), public profile, email & recap preferences, legal acceptance, roles, submission eligibility, dashboard notice.',
    {},
    READ,
    async () => {
      const [profile, eligibility, notice] = await Promise.all([
        client.op('myProfile'),
        client.op('mySubmissionEligibility').catch((e) => ({ error: String(e.message ?? e) })),
        client.op('notice').catch(() => null),
      ]);
      return { ...profile.me, submissionEligibility: (eligibility as any)?.me?.submissionEligibility ?? eligibility, notice: notice?.notice };
    },
  );

  tool(
    'cg_update_profile',
    'Update developer profile',
    `Updates account fields. Only send fields to change. Input: ${inputsDoc('profileUpdate', 'DeveloperProfileGranularUpdateInput')}`,
    { input: anyObject },
    WRITE,
    async ({ input }) => (await client.op('profileUpdate', { input })).developerProfileGranularUpdate,
  );

  tool(
    'cg_update_public_profile',
    'Update public profile',
    `Updates the public developer page (display name and social links). Input: ${inputsDoc('publicProfileUpdate', 'DeveloperPublicProfileUpdateInput')}`,
    { input: anyObject },
    WRITE,
    async ({ input }) => client.op('publicProfileUpdate', { input }),
  );

  tool(
    'cg_update_email_preferences',
    'Update email preferences',
    `Sets feedback / IAP support emails and newsletter & recap opt-ins. All fields are required: read cg_get_profile first and change what you need. A changed email gets a verification code (use cg_verify_email). Input: ${inputsDoc('emailPreferencesUpdate', 'UpdateEmailPreferencesInput')}`,
    { input: anyObject },
    WRITE,
    async ({ input }) => (await client.op('emailPreferencesUpdate', { input })).developerUpdateEmailPreferences,
  );

  tool(
    'cg_verify_email',
    'Verify email',
    'Confirms a feedback or IAP support email with the code CrazyGames sent to it. id is your developer id (cg_get_profile id).',
    { id: z.string(), code: z.string(), emailType: z.enum(['gameFeedbackEmail', 'iapSupportEmail']) },
    WRITE,
    async (input) => client.op('verifyEmail', { input }),
  );

  tool(
    'cg_create_developer_account',
    'Create developer account',
    'Turns a freshly signed-up CrazyGames login into a developer account (what the portal does after registration). Only needed once.',
    {},
    WRITE,
    async () => client.op('developerCreate'),
  );

  tool(
    'cg_preferences',
    'Dashboard preferences',
    'Reads, or with `save` replaces, the dashboard UI preferences (feedback table column order and hidden columns).',
    { save: z.object({ columnsOrder: z.array(z.string()), hiddenColumns: z.array(z.string()) }).optional() },
    WRITE,
    async ({ save }) =>
      save
        ? client.op('developerPreferencesSave', { input: { gameFeedbackTablePreferences: save } })
        : client.op('developerPreferences'),
  );

  // ===== Games & submissions =====

  tool(
    'cg_list_games',
    'List my games',
    'All your games/submissions: id (submission UUID), slug, name, game status (SUBMISSION, BASIC_LAUNCH, FULL_LAUNCH, ...), review status, pending updates, active feedback and the latest submitted build.',
    { includeBuilds: z.boolean().default(false).describe('Include the full latest build (files, QA) for each game') },
    READ,
    async ({ includeBuilds }) => {
      const subs = ((await client.op('mySubmissions')).me.submissions as any[]).map((s) => ({
        ...s,
        // A cover not yet approved only has a long signed download link: say so instead of returning it.
        landscapeCover: s.landscapeCover?.path ? { path: s.landscapeCover.path } : s.landscapeCover ? 'pending review (no public path yet)' : null,
      }));
      return includeBuilds
        ? subs
        : subs.map(({ latestNonDraftBuild, ...s }: any) => ({
            ...s,
            latestBuild: latestNonDraftBuild && { id: latestNonDraftBuild.id, status: latestNonDraftBuild.status, createdAt: latestNonDraftBuild.createdAt, loaderType: latestNonDraftBuild.loaderType },
          }));
    },
  );

  tool(
    'cg_get_game',
    'Get game / submission',
    'Everything the portal shows for one game: info, category & tags, description, controls, store links, status history, launch phase dates, revenue-share form, multiplayer options, leaderboard config, art versions & feedback, builds (files, platform flags, QA results, review feedback) and reviewer feedback. Use `sections` to trim the output. Builds come newest first, the latest 3 by default (`buildLimit`; buildsTotal tells how many exist).',
    {
      submissionId,
      sections: z
        .array(z.enum(['info', 'builds', 'artwork', 'feedback', 'leaderboard', 'history']))
        .optional()
        .describe('Limit output; default all'),
      buildLimit: z.number().int().min(1).max(500).default(3).describe('How many builds to include, newest first (a live game can have dozens, each with files and QA)'),
    },
    READ,
    async ({ submissionId, sections, buildLimit }) => {
      const full = await getSubmission(submissionId);
      const builds = [...(full.gameBuilds ?? [])].sort((a: any, b: any) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      const s = { ...full, gameBuilds: builds.slice(0, buildLimit), buildsTotal: builds.length };
      if (!sections?.length) return s;
      const pick = (keys: string[]) => Object.fromEntries(keys.filter((k) => k in s).map((k) => [k, s[k]]));
      const out: Json = pick(['id', 'slug', 'gameName', 'gameStatus', 'status', 'businessStatus']);
      if (sections.includes('info'))
        Object.assign(out, pick(['categoryId', 'categoryName', 'tagIds', 'description', 'controls', 'marketingCreativesUrl', 'steamStoreLink', 'appStoreLink', 'playStoreLink', 'multiplayerOptions', 'rawRevenueShareOptions', 'legalFormStatus', 'isFullLaunch', 'isOnBasicLaunch', 'basicLaunchOn', 'basicLaunchExpiresOn', 'basicLaunchEffectiveEndsOn', 'toolsUsed', 'toolsUsedOther', 'createdAt', 'submittedOn']), { gameId: s.game?.id });
      if (sections.includes('builds')) Object.assign(out, pick(['gameBuilds', 'buildsTotal', 'hasPendingBuildUpdate', 'filesChanged']));
      if (sections.includes('artwork')) Object.assign(out, pick(['artworkVersions', 'landscapeCover', 'hasPendingArtUpdate', 'currentArtFeedback', 'allArtFeedback', 'canRunArtworkExperiments', 'hasActiveArtworkExperiment']));
      if (sections.includes('feedback')) Object.assign(out, pick(['generalFeedback', 'currentBuildFeedback', 'allBuildFeedback', 'rejectionFeedback']));
      if (sections.includes('leaderboard')) Object.assign(out, { game: s.game });
      if (sections.includes('history')) Object.assign(out, pick(['statusChanges']));
      return out;
    },
  );

  tool(
    'cg_list_categories_and_tags',
    'Categories and tags',
    'All categories and tags (ids and names) to use as categoryId / tagIds on a submission.',
    {},
    READ,
    // tags and categories are public: no login needed
    async () => client.graphql(OPERATIONS.gameDetails.document, {}, OPERATIONS.gameDetails.name, false),
  );

  tool(
    'cg_get_game_business',
    'Game business overview',
    'The live game record: loader, platform flags, votes, score, plays this week, average playtime, revenue (7d, 30d, all time), SDK usage, revenue-share agreements and business tier. Takes the numeric game id. ' +
      'Fields the API refuses for this account (often the revenue-share agreements) are left out and listed in `unavailable`.',
    { gameId },
    READ,
    async ({ gameId }) => {
      try {
        return (await client.op('gameBusiness', { id: gameId })).game;
      } catch (e) {
        if (!(e instanceof GraphQLRequestError)) throw e;
        const game = (e.data as any)?.game;
        if (game) return { ...game, unavailable: erroredFields(e) };
        // The refused field can null the whole game: ask again without the agreements.
        const doc = OPERATIONS.gameBusiness.document.replace(/\s*revenueShareAgreements\s*\{[^}]*\}/, '');
        if (doc === OPERATIONS.gameBusiness.document) throw e;
        const r = await client.graphql(doc, { id: gameId }, OPERATIONS.gameBusiness.name);
        return { ...r.game, unavailable: ['game.revenueShareAgreements'], note: 'The API refuses the revenue-share agreements (end dates, shares) for this account; the portal shows them.' };
      }
    },
  );

  tool(
    'cg_upload_build',
    'Upload game build',
    'Uploads a local game build (a folder or a .zip; the folder holding index.html becomes the root) to CrazyGames storage and returns `gameFiles` for cg_create_submission / cg_update_submission. You rarely need this directly: those tools take `buildPath` and upload for you.',
    { buildPath: z.string().describe('Absolute path to the build folder or .zip') },
    WRITE,
    async ({ buildPath }) => {
      const r = await uploadBuild(client, buildPath);
      return { fileCount: r.files.length, totalBytes: r.totalBytes, root: r.root, gameFiles: r.files };
    },
  );

  tool(
    'cg_upload_file',
    'Upload image or video',
    'Uploads one local file (cover image or gameplay video) and returns the uploaded file { path, size, uploadId }. cg_update_art does this for you.',
    { filePath: z.string() },
    WRITE,
    async ({ filePath }) => uploadSingleFile(client, filePath),
  );

  tool(
    'cg_create_submission',
    'Create game submission',
    'Creates a new draft game (the portal\'s "Submit a game" step 1). Give `buildPath` for a local build (uploaded automatically) or `iframeLink` with gameLoaderType "iframe". Next steps: cg_update_submission (category, tags, description, controls), cg_update_art (covers), cg_update_legal_form, then STOP for the QA step, which a person does in the portal (cg_qa_preview gives the link), and only after they finished it cg_submit_for_approval. See cg_guide.',
    {
      gameName: z.string(),
      gameLoaderType: z.enum(LOADER_TYPES).describe('Engine. html5 for plain web builds, unity6/unity2022..., godot, construct, iframe (externally hosted), ...'),
      buildPath: z.string().optional().describe('Absolute path to the build folder or .zip'),
      iframeLink: z.string().optional().describe('For gameLoaderType "iframe": the URL of the hosted game'),
      fullscreen: z.enum(['NOT_SUPPORTED', 'SUPPORTED', 'ADDS_VALUE', 'REQUIRED']).default('SUPPORTED'),
      isIOSFriendly: z.boolean().default(false),
      isAndroidFriendly: z.boolean().default(false),
      orientation: z.enum(['PORTRAIT', 'LANDSCAPE', 'BOTH']).optional().describe('Required when mobile friendly'),
      isChromebookFriendly: z.boolean().default(false),
      progressSaveType: z
        .enum(['UNKNOWN', 'PLAYERPREFS', 'CUSTOM', 'LOCALSTORAGE', 'NO', 'NOTNEEDED', 'INGAME', 'INGAMEAUTOLOGIN', 'SDKPS'])
        .default('UNKNOWN')
        .describe('How progress is saved. SDKPS = CrazyGames SDK data module'),
      unitySaveFileName: z.string().optional().describe('Unity only, when progress is saved to a custom file'),
      hasIAP: z.boolean().default(false),
      hasLeaderboard: z.boolean().default(false),
      leaderboardGuide: z.string().optional().describe('Max 50 chars, required with hasLeaderboard'),
      leaderboardOptions: z.string().optional().describe('JSON string: scoreSorting, scoreLabel, minValue, maxValue, cooldownSeconds, apiKey/encryptionKey'),
      platformAudioMuteSupported: z.boolean().default(false),
      multiplayerOptions: anyObject.optional().describe(inputsDoc('submissionCreate', 'MultiplayerOptionsInput')),
      gameFiles: z.array(anyObject).optional().describe('Already-uploaded files from cg_upload_build (instead of buildPath)'),
      extra: anyObject.optional().describe('Any other DeveloperSubmissionCreateInput fields (gameJamId, invitationId)'),
    },
    WRITE,
    async (a) => {
      let gameFiles = (a.gameFiles as UploadedFileInput[] | undefined) ?? [];
      if (a.buildPath) gameFiles = (await uploadBuild(client, a.buildPath)).files;
      if (a.gameLoaderType !== 'iframe' && gameFiles.length === 0) throw new Error('Give buildPath (or gameFiles) for a non-iframe game');
      if (a.gameLoaderType === 'iframe' && !a.iframeLink) throw new Error('iframeLink is required for gameLoaderType "iframe"');
      const input = {
        gameName: a.gameName,
        gameLoaderType: a.gameLoaderType,
        gameFiles: a.gameLoaderType === 'iframe' ? [] : gameFiles,
        iframeLink: a.iframeLink,
        fullscreen: a.fullscreen,
        isIOSFriendly: a.isIOSFriendly,
        isAndroidFriendly: a.isAndroidFriendly,
        orientation: a.isIOSFriendly || a.isAndroidFriendly ? (a.orientation ?? null) : null,
        isChromebookFriendly: a.isChromebookFriendly,
        apsDetail: { progressType: a.progressSaveType },
        unitySaveFileNames: a.unitySaveFileName ? [a.unitySaveFileName] : undefined,
        hasIAP: a.hasIAP,
        hasLeaderboard: a.hasLeaderboard,
        leaderboardGuide: a.leaderboardGuide ?? null,
        leaderboardOptions: a.leaderboardOptions ?? null,
        platformAudioMuteSupported: a.platformAudioMuteSupported,
        multiplayerOptions: a.multiplayerOptions,
        ...(a.extra ?? {}),
      };
      const created = (await client.op('submissionCreate', { input })).developerSubmissionCreate;
      const b = latestBuild(created);
      return {
        id: created.id,
        slug: created.slug,
        gameName: created.gameName,
        status: created.status,
        gameStatus: created.gameStatus,
        latestBuild: b?.id,
        previewUrl: `${PORTAL_URL}/games/${created.id}`,
        ...(b ? { qaPreviewUrl: qaPreviewUrl(created.id, b.id) } : {}),
        next:
          'Fill info, covers and legal form (cg_update_submission, cg_update_art, cg_update_legal_form). Then STOP: a person does the QA step in the portal with qaPreviewUrl. ' +
          'Give them the link, end your turn, and call cg_submit_for_approval only after they tell you the QA page is done.',
      };
    },
  );

  tool(
    'cg_update_submission',
    'Update game submission',
    'Changes a game\'s info and/or uploads a new build version. Send only the fields to change in `changes`; the server reads the current submission and fills in the rest, as the portal form does. A `buildPath` (or `changes.gameFiles`) makes a new build version; after that the agent must STOP: a person does the QA step for the build in the portal (the result gives qaPreviewUrl). ' +
      'Fields: gameName, categoryId, tagIds, description, controls, fullscreen, isIOSFriendly, isAndroidFriendly, orientation, isChromebookFriendly, apsDetail {progressType}, unitySaveFileNames, hasIAP, hasLeaderboard, leaderboardGuide, leaderboardOptions, platformAudioMuteSupported, multiplayerOptions, iframeLink, gameLoaderType, steamStoreLink, appStoreLink, playStoreLink, playStoreDownloads, appStoreDownloads, steamDownloads, marketingCreativesUrl, allowEmbed, toolsUsed, toolsUsedOther, gameFiles.',
    {
      submissionId,
      changes: anyObject.default({}),
      buildPath: z.string().optional().describe('Absolute path of a new build folder or .zip to upload as the new version'),
      updateStep: z.enum(['baseInfo', 'details', 'fullEdit', 'iframe']).optional().describe('Default: baseInfo/details for drafts, fullEdit afterwards'),
      dryRun: z.boolean().default(false).describe('Return the merged input without sending it'),
    },
    WRITE,
    async ({ submissionId, changes, buildPath, updateStep, dryRun }) => {
      const sub = await getSubmission(submissionId);
      const c: Json = { ...changes };
      if (buildPath) {
        const up = await uploadBuild(client, buildPath);
        c.gameFiles = up.files;
      }
      const input = buildUpdateInput(sub, c, updateStep);
      if (dryRun) return { dryRun: true, input };
      const updated = (await client.op('submissionUpdate', { input })).developerSubmissionUpdate;
      const b = latestBuild(updated);
      const newBuild = !!buildPath || 'gameFiles' in changes;
      return {
        id: updated.id,
        slug: updated.slug,
        status: updated.status,
        gameStatus: updated.gameStatus,
        hasPendingBuildUpdate: updated.hasPendingBuildUpdate,
        latestBuild: b && { id: b.id, status: b.status, createdAt: b.createdAt, files: b.files?.length, hasQaResult: !!b.qaResult },
        ...(newBuild && b ? { qaPreviewUrl: qaPreviewUrl(updated.id, b.id), forThePerson: PERSON_STEPS, next: QA_STOP } : {}),
      };
    },
  );

  tool(
    'cg_update_art',
    'Update covers & videos',
    'Sets cover images (16x9 landscape 1920x1080, 2x3 portrait 800x1200, 1x1 square 800x800) and optional gameplay videos for a game from local files. Covers you leave out keep their current image. Videos need ffprobe on PATH or explicit width/height. On a live game this creates an art update for review.',
    {
      submissionId,
      covers: z
        .object({ '16x9': z.string().optional(), '2x3': z.string().optional(), '1x1': z.string().optional() })
        .default({})
        .describe('Absolute paths of image files per size'),
      landscapeVideo: z.object({ path: z.string(), width: z.number().int().optional(), height: z.number().int().optional() }).optional(),
      portraitVideo: z.object({ path: z.string(), width: z.number().int().optional(), height: z.number().int().optional() }).optional(),
    },
    WRITE,
    async ({ submissionId, covers, landscapeVideo, portraitVideo }) => {
      const sub = await getSubmission(submissionId);
      const gameCovers = currentCovers(sub);
      for (const size of COVER_SIZES) {
        const p = (covers as Record<string, string | undefined>)[size];
        if (!p) continue;
        const up = await uploadSingleFile(client, p);
        const entry = { size, uploadedFile: { path: up.path, size: up.size, uploadId: up.uploadId } };
        const i = gameCovers.findIndex((c) => c.size === size);
        if (i >= 0) gameCovers[i] = entry;
        else gameCovers.push(entry);
      }
      const videos: Json = { ...(currentVideos(sub) ?? {}) };
      const doVideo = async (v: { path: string; width?: number; height?: number }, prefix: '' | 'portrait') => {
        const dims = v.width && v.height ? { width: v.width, height: v.height } : await probeVideo(v.path);
        if (!dims) throw new Error(`Could not read size of ${v.path}: install ffprobe or pass width and height`);
        const up = await uploadSingleFile(client, v.path);
        const r = (await client.op('videoThumbnailCreate', { input: { uploadId: up.uploadId, slug: sub.slug, ...dims } })).videoThumbnailCreate;
        videos[prefix ? 'portraitVideoOriginal' : 'videoOriginal'] = r.original;
        videos[prefix ? 'portraitVideoThumbnail' : 'videoThumbnail'] = r.thumbnail;
      };
      if (landscapeVideo) await doVideo(landscapeVideo, '');
      if (portraitVideo) await doVideo(portraitVideo, 'portrait');
      const gameVideos = Object.values(videos).some(Boolean) ? videos : null;
      const updated = (await client.op('submissionUpdateArt', { input: { id: sub.id, gameCovers, gameVideos } })).developerSubmissionUpdateArt;
      return { id: updated.id, hasPendingArtUpdate: updated.hasPendingArtUpdate, covers: gameCovers.map((c) => c.size), gameVideos };
    },
  );

  tool(
    'cg_update_marketing_creatives',
    'Set marketing creatives link',
    'Sets the link to marketing creatives (a shared folder with extra art/trailers) for a game.',
    { submissionId, marketingCreativesUrl: z.string().nullable() },
    WRITE,
    async ({ submissionId, marketingCreativesUrl }) =>
      (await client.op('submissionUpdateMarketingCreatives', { input: { id: submissionId, marketingCreativesUrl } })).developerSubmissionUpdateMarketingCreatives?.id,
  );

  tool(
    'cg_update_legal_form',
    'Revenue share / legal form',
    'Fills the submission\'s revenue-share (legal) form: eligibility, exclusivity, whether the CrazyGames SDK is implemented, suitability for children, custom contract.',
    {
      submissionId,
      isEligible: z.boolean().describe('You own the rights and the game is eligible for revenue share'),
      makeExclusive: z.boolean().describe('Offer the game exclusively to CrazyGames (higher share)'),
      hasImplementedSDK: z.boolean(),
      suitableForChildren: z.boolean(),
      hasCustomContract: z.boolean().default(false),
    },
    WRITE,
    async ({ submissionId, ...rs }) => {
      const r = (await client.op('submissionUpdateLegalForm', { input: { id: submissionId, revenueShareInputV3: rs } })).developerSubmissionUpdateLegalForm;
      return { id: r?.id, legalFormStatus: r?.legalFormStatus, rawRevenueShareOptions: r?.rawRevenueShareOptions };
    },
  );

  tool(
    'cg_qa_preview',
    'QA preview link and QA status',
    'The QA step is done by a person in the portal, never by the agent. This gives the link to the CrazyGames QA preview for a build (latest by default) and the steps for the person, and tells whether the QA result for that build is in. ' +
      'Give the person qaPreviewUrl and end your turn; when they say they are done, call this again: hasQaResult true (with what the QA tool detected and their update notes) means you can continue.',
    { submissionId, gameBuildId: z.string().optional() },
    READ,
    async ({ submissionId, gameBuildId }) => {
      const sub = await getSubmission(submissionId);
      const build = gameBuildId ? sub.gameBuilds?.find((b: any) => b.id === gameBuildId) : latestBuild(sub);
      if (!build) throw new Error('No build found on this submission');
      const base = { qaPreviewUrl: qaPreviewUrl(submissionId, build.id), gameBuildId: build.id, buildStatus: build.status, hasQaResult: !!build.qaResult };
      if (build.qaResult)
        return {
          ...base,
          detectedSDKFunctionality: build.qaResult.detectedSDKFunctionality,
          updateNotes: build.updateNotes,
          next: 'The person finished QA for this build. Continue: on a live game the update is in review (cg_get_game); a draft goes to review with cg_submit_for_approval.',
        };
      return { ...base, forThePerson: PERSON_STEPS, next: QA_STOP };
    },
  );

  tool(
    'cg_qa_checklist',
    'QA checklist (to prepare the person)',
    'Read-only help for the person who does QA: lists the checks the portal QA page will ask for this game (manual ones they answer, automatic ones the QA preview measures while they play) and, with buildPath, the CrazyGames SDK calls found in the local build, i.e. what they should trigger in the preview. ' +
      'It saves nothing: QA results are filled in and submitted by the person in the portal. You may draft update notes and an ad scenario for them to paste.',
    {
      submissionId,
      gameBuildId: z.string().optional().describe('Defaults to the latest build'),
      buildPath: z.string().optional().describe('Local build folder (or .html/.js file) to scan for CrazyGames SDK calls'),
    },
    READ,
    async (a) => {
      const sub = await getSubmission(a.submissionId);
      const build = a.gameBuildId ? sub.gameBuilds?.find((b: any) => b.id === a.gameBuildId) : latestBuild(sub);
      if (!build) throw new Error('No build found on this submission');
      const scan = a.buildPath ? await scanBuildForSdk(a.buildPath) : undefined;
      const detected: string[] = scan?.detectedSDKFunctionality ?? build.qaResult?.detectedSDKFunctionality ?? [];
      let usesCustomBuild: boolean | null = null;
      try {
        usesCustomBuild = JSON.parse(build.loaderConfigJson ?? '{}').usesCustomBuildScript ?? false;
      } catch {
        /* keep null */
      }
      const ctx: QaCtx = {
        isFullLaunch: !!sub.isFullLaunch,
        isMultiplayer: !!sub.multiplayerOptions?.isMultiplayer,
        isMobileFriendly: sub.mobileFriendly ?? !!(build.iosFriendly || build.androidFriendly),
        hasIap: !!build.hasIap,
        progressSaveType: build.apsConfig?.progressType,
        sdkInitialized: detected.length > 0 || scan?.sdkLoadedFromUs === true,
        detected,
        loaderType: build.loaderType ?? 'html5',
        totalSizeBytes: build.totalFileSize ?? null,
        usesCustomBuild,
      };
      const checks = applicableChecks(ctx);
      const hasAds = detected.some((f) => f.startsWith('request') && /Ad$|Banner$/.test(f));
      return {
        gameBuildId: build.id,
        qaPreviewUrl: qaPreviewUrl(a.submissionId, build.id),
        triggerInPreview: detected,
        ...(scan ? { scan: { files: scan.scannedFiles, sdkLoadedFromUs: scan.sdkLoadedFromUs, note: scan.note } } : {}),
        personAnswers: checks.filter((k) => k.type === 'manual').map((k) => ({ key: k.key, check: k.label, ...(k.values ? { values: k.values } : {}) })),
        measuredByPreview: checks.filter((k) => k.type === 'automatic').map((k) => ({ key: k.key, check: k.label })),
        updateNotesRequired: sub.status !== 'DRAFT',
        adScenarioRequired: !!sub.isFullLaunch && hasAds,
        next: QA_STOP,
      };
    },
  );

  tool(
    'cg_submit_for_approval',
    'Submit for review',
    'Sends a draft (or an update) to CrazyGames for review. Requires info, details, covers, legal form and QA to be complete; the error lists what is missing. Refuses while the latest build has no QA result: a person must do the QA step in the portal first (cg_qa_preview).',
    { submissionId },
    WRITE,
    async ({ submissionId }) => {
      const sub = await getSubmission(submissionId);
      const b = latestBuild(sub);
      if (b && !b.qaResult)
        throw new Error(`Build ${b.id} has no QA result yet. ${QA_STOP} qaPreviewUrl: ${qaPreviewUrl(submissionId, b.id)}`);
      return client.op('submissionSubmitForApproval', { input: { id: submissionId } });
    },
  );

  tool(
    'cg_release',
    'Release game',
    'Releases an approved game (or approved update) to players, for developers with release rights. Check cg_get_game first (status, developer.hasReleaseRights).',
    { submissionId },
    WRITE,
    async ({ submissionId }) => {
      const r = (await client.op('submissionRelease', { input: { id: submissionId } })).developerSubmissionRelease;
      return { id: r?.id, status: r?.status, gameStatus: r?.gameStatus };
    },
  );

  tool(
    'cg_restart_basic_launch',
    'Restart Basic Launch',
    'Restarts the Basic Launch test period for a game after an improved build (allowed once per game when offered in the portal).',
    { submissionId },
    WRITE,
    async ({ submissionId }) => {
      const r = (await client.op('submissionRestartBasicLaunch', { input: { id: submissionId } })).developerSubmissionRestartBasicLaunch;
      return { id: r.id, status: r.status, basicLaunchExpiresOn: r.basicLaunchExpiresOn, basicLaunchRestartedByDeveloperOn: r.basicLaunchRestartedByDeveloperOn };
    },
  );

  tool(
    'cg_delete_submission',
    'Delete submission',
    'Permanently deletes a submission (drafts / unreleased games). Cannot be undone. Requires confirm: true.',
    { submissionId, confirm: z.literal(true) },
    DESTRUCTIVE,
    async ({ submissionId }) => client.op('submissionDelete', { input: { id: submissionId } }),
  );

  tool(
    'cg_delete_build',
    'Discard draft build',
    'Discards a draft game build (an uploaded version that was not submitted). Requires confirm: true.',
    { gameBuildId: z.string(), confirm: z.literal(true) },
    DESTRUCTIVE,
    async ({ gameBuildId }) => client.op('gameBuildDelete', { input: { id: gameBuildId } }),
  );

  // ===== Stats & revenue =====

  const period = z
    .enum(['YESTERDAY', 'LAST_7_DAYS', 'LAST_14_DAYS', 'LAST_30_DAYS', 'LAST_3_MONTHS', 'LAST_6_MONTHS', 'ALL_TIME', 'CUSTOM'])
    .default('LAST_30_DAYS');

  tool(
    'cg_games_overview_stats',
    'All games stats',
    'Dashboard overview: per game players, playtime, plays, conversion, retention, revenue and ad impressions for a period.',
    { period, range: dateRange.optional() },
    READ,
    async ({ period, range }) => {
      const [stats, freshness] = await Promise.all([
        client.op('myGamesStats', { period, options: range ?? null }),
        client.op('statsFreshness').catch(() => null),
      ]);
      return { ...stats.me, statsFreshness: freshness?.statsFreshness };
    },
  );

  tool(
    'cg_game_stats',
    'Game stats',
    'One game\'s analytics for a period: active/new/returning players, lifetime playtime, plays, loading time, D1/D7/D15 retention, impressions, CTR, conversion, revenue and ad impressions, with CrazyGames benchmarks (top 20% / average / top 80%). Optional device split.',
    { slug, period, range: dateRange.optional(), device: z.enum(['desktop', 'mobile']).optional() },
    READ,
    async ({ slug, period, range, device }) => client.op('gameStats', { slug, period, options: range ?? null, device: device ?? null }),
  );

  tool(
    'cg_daily_game_stats',
    'Daily game stats',
    'Day-by-day analytics (players, playtime, retention, revenue, ...) for one game between two dates: the dashboard charts.',
    { slug, from: z.string().describe('YYYY-MM-DD'), until: z.string().describe('YYYY-MM-DD') },
    READ,
    async ({ slug, from, until }) => client.op('dailyGameStats', { slug, options: { from, until } }),
  );

  tool(
    'cg_basic_launch_stats',
    'Basic Launch stats',
    'Basic Launch results for a game: metrics per platform compared to the thresholds for Full Launch.',
    { slug },
    READ,
    async ({ slug }) => client.op('basicLaunchStats', { slug }),
  );

  tool(
    'cg_revenue',
    'Monthly revenue',
    'Revenue balance per game for a month (ad, IAP and other revenue, revenue share applied) and the applicable agreement. Data freshness included.',
    { year: z.number().int(), month: z.number().int().min(1).max(12) },
    READ,
    async ({ year, month }) => {
      const [rev, freshness] = await Promise.all([
        client.op('revenueBalances', { input: { year, month } }),
        client.op('statsFreshness').catch(() => null),
      ]);
      return { ...rev.me, statsFreshness: freshness?.statsFreshness };
    },
  );

  tool(
    'cg_payouts',
    'Payouts (Tipalti)',
    'Payout setup status from Tipalti (payee details, payable state) and the Tipalti portal URLs for payment details, invoices and payment history. Open the URLs in a browser; they are short-lived and personal.',
    {},
    READ,
    async () => {
      const [user, urls] = await Promise.all([
        client.op('tipaltiUserData').catch((e) => ({ error: String(e.message ?? e) })),
        client.op('tipaltiIframeUrls').catch((e) => ({ error: String(e.message ?? e) })),
      ]);
      return { tipaltiUserData: (user as any).tipaltiUserData ?? user, tipaltiUrls: (urls as any).tipaltiIframeUrls ?? urls };
    },
  );

  // ===== Artwork & experiments =====

  tool(
    'cg_list_artwork_versions',
    'Artwork versions',
    'All cover/video versions of a game with review status and art feedback.',
    { submissionId },
    READ,
    async ({ submissionId }) => (await client.op('artworkVersions', { submissionId })).me.submission.artworkVersions,
  );

  tool(
    'cg_list_artwork_experiments',
    'Artwork A/B tests',
    'A/B tests of covers/videos for a game: name, type, status, dates, winner.',
    { submissionId },
    READ,
    async ({ submissionId }) => (await client.op('artworkExperiments', { submissionId })).me.submission.artworkExperiments,
  );

  tool(
    'cg_get_artwork_experiment',
    'Artwork A/B test details',
    'One artwork experiment with baseline and variant art, and optionally its results (CTR, conversion, playtime per arm, daily), split by device or new/returning users.',
    {
      submissionId,
      experimentId: z.string(),
      includeStats: z.boolean().default(true),
      device: z.enum(['desktop', 'mobile']).optional(),
      userType: z.enum(['new', 'returning']).optional(),
    },
    READ,
    async ({ submissionId, experimentId, includeStats, device, userType }) => {
      const exp = (await client.op('artworkExperiment', { submissionId, experimentId })).me.submission.artworkExperiment;
      if (!includeStats) return exp;
      const stats = await client
        .op('artworkExperimentStats', { submissionId, experimentId, device: device ?? null, userType: userType ?? null })
        .then((d: any) => d.me.submission.artworkExperiment.stats)
        .catch((e: Error) => ({ error: e.message }));
      return { ...exp, stats };
    },
  );

  tool(
    'cg_create_artwork_experiment',
    'Create artwork A/B test',
    'Creates an A/B test of new covers and/or videos against the current art. Variant covers come from local files (uploaded for you); covers you leave out reuse the current ones. Set start: true to start right away.',
    {
      submissionId,
      name: z.string(),
      description: z.string().optional(),
      type: z.enum(['COVERS', 'VIDEOS', 'BOTH']),
      covers: z.object({ '16x9': z.string().optional(), '2x3': z.string().optional(), '1x1': z.string().optional() }).default({}),
      gameVideos: anyObject.optional().describe('ArtVideoInput {videoOriginal, videoThumbnail, portraitVideoOriginal, portraitVideoThumbnail}; use cg_upload_file + the thumbnails from cg_update_art flow'),
      start: z.boolean().default(false),
    },
    WRITE,
    async ({ submissionId, name, description, type, covers, gameVideos, start }) => {
      const sub = await getSubmission(submissionId);
      const gameCovers = currentCovers(sub);
      for (const size of COVER_SIZES) {
        const p = (covers as Record<string, string | undefined>)[size];
        if (!p) continue;
        const up = await uploadSingleFile(client, p);
        const entry = { size, uploadedFile: { path: up.path, size: up.size, uploadId: up.uploadId } };
        const i = gameCovers.findIndex((c) => c.size === size);
        if (i >= 0) gameCovers[i] = entry;
        else gameCovers.push(entry);
      }
      return (
        await client.op('artworkExperimentCreate', {
          input: { submissionId, name, description, type, gameCovers, gameVideos: gameVideos ?? currentVideos(sub), start },
        })
      ).developerCreateArtworkExperiment;
    },
  );

  tool(
    'cg_artwork_experiment_action',
    'Control artwork A/B test',
    'start | stop | revert_to_draft | archive an artwork experiment, or pick_winner (BASELINE or VARIANT) to apply the winning art.',
    {
      experimentId: z.string(),
      action: z.enum(['start', 'stop', 'revert_to_draft', 'pick_winner', 'archive']),
      winner: z.enum(['BASELINE', 'VARIANT']).optional(),
    },
    WRITE,
    async ({ experimentId, action, winner }) => {
      const map: Record<string, OperationKey> = {
        start: 'artworkExperimentStart',
        stop: 'artworkExperimentStop',
        revert_to_draft: 'artworkExperimentRevertToDraft',
        pick_winner: 'artworkExperimentPickWinner',
        archive: 'artworkExperimentArchive',
      };
      if (action === 'pick_winner' && !winner) throw new Error('winner is required for pick_winner');
      const input = action === 'pick_winner' ? { id: experimentId, winner } : { id: experimentId };
      const data = await client.op(map[action], { input });
      return Object.values(data)[0];
    },
  );

  // ===== Leaderboards =====

  tool(
    'cg_get_leaderboard',
    'Leaderboard scores & seasons',
    'The game\'s leaderboard as the dashboard shows it: current-season scores (rank, player, country, score, play time, flagged-as-suspicious and why) with paging and filters, plus per-season stats (players, high score, top-100 average, returning players, retention).',
    {
      submissionId,
      offset: z.number().int().default(0),
      limit: z.number().int().max(200).default(50),
      accountId: z.string().optional().describe('Only this player'),
      score: z.object({ operator: z.enum(['LT', 'GT', 'EQ']), value: z.number() }).optional().describe('Score filter, e.g. GT 1000000 to find suspicious scores'),
      include: z.array(z.enum(['scores', 'seasons'])).default(['scores', 'seasons']),
    },
    READ,
    async ({ submissionId, offset, limit, accountId, score, include }) => {
      const out: Json = {};
      if (include.includes('scores')) {
        const sub = await getSubmission(submissionId);
        if (!sub.game?.id) throw new Error('This submission has no live game yet, so it has no leaderboard');
        const filters = accountId || score ? { accountId, score } : undefined;
        out.scores = (await client.op('leaderboardScores', { submissionId, input: { gameId: sub.game.id, offset, limit, filters } })).me.submission.leaderboardScores;
      }
      if (include.includes('seasons')) {
        out.seasons = (await client.op('leaderboardSeasonStats', { submissionId })).me.submission.leaderboardSeasonStats;
      }
      return out;
    },
  );

  tool(
    'cg_update_leaderboard_options',
    'Leaderboard settings',
    'Sets a game\'s leaderboard options. leaderboardOptions is a JSON string: {"scoreSorting":"DESC"|"ASC","scoreLabel":"...","minValue":n,"maxValue":n,"cooldownSeconds":n,"encryptionKey"|"apiKey":"..."}. Read the current value via cg_get_game sections ["leaderboard"].',
    { submissionId, leaderboardOptions: z.union([z.string(), anyObject]) },
    WRITE,
    async ({ submissionId, leaderboardOptions }) => {
      const opts = typeof leaderboardOptions === 'string' ? leaderboardOptions : JSON.stringify(leaderboardOptions);
      const r = (await client.op('leaderboardOptionsUpdate', { input: { id: submissionId, leaderboardOptions: opts } })).developerUpdateLeaderboardOptions;
      return { id: r.id, game: r.game };
    },
  );

  tool(
    'cg_reset_leaderboard_season',
    'Reset leaderboard season',
    'Deletes all scores of the current leaderboard season of a game. Cannot be undone. Requires confirm: true.',
    { submissionId, confirm: z.literal(true) },
    DESTRUCTIVE,
    async ({ submissionId }) => client.op('leaderboardResetSeason', { input: { id: submissionId } }),
  );

  tool(
    'cg_moderate_leaderboard_score',
    'Moderate leaderboard score',
    'Deletes a player\'s leaderboard score (action "delete") or approves a score flagged as suspicious ("approve_flagged"). userId and seasonId come from cg_get_leaderboard.',
    { gameId, userId: z.string(), seasonId: z.string(), action: z.enum(['delete', 'approve_flagged']) },
    DESTRUCTIVE,
    async ({ gameId, userId, seasonId, action }) =>
      client.op(action === 'delete' ? 'leaderboardDeleteScore' : 'leaderboardApproveFlaggedScore', { input: { gameId, userId, seasonId } }),
  );

  tool(
    'cg_update_leaderboard_flagging',
    'Leaderboard cheat flagging',
    'Turns automatic flagging of suspicious leaderboard scores on/off and whether flagged scores are deleted automatically.',
    { gameId, leaderboardFlaggingDisabled: z.boolean(), leaderboardAutoDeleteFlaggedScores: z.boolean() },
    WRITE,
    async (input) => (await client.op('leaderboardFlaggingUpdate', { input })).developerUpdateLeaderboardFlagging,
  );

  // ===== Player feedback =====

  tool(
    'cg_list_feedback',
    'Player feedback',
    'Player feedback / bug reports for a game, newest first: type, text (with English translation), country, OS, device, browser, game context, screenshot, read/archived state. Filter by type, dates, read/archived, os, device, browser.',
    {
      gameId,
      filter: feedbackFilter,
      offset: z.number().int().default(0),
      limit: z.number().int().max(200).default(50),
      sortOrder: z.enum(['ASC', 'DESC']).default('DESC'),
    },
    READ,
    async (a) => (await client.op('feedbacks', a)).gameFeedbacks,
  );

  tool(
    'cg_feedback_insights',
    'Feedback charts',
    'Aggregates for a game\'s feedback: counts per type, per OS, type timeline (DAY/WEEK/MONTH buckets), daily reports per 1000 plays, and the filter values available.',
    {
      gameId,
      filter: feedbackFilter,
      include: z
        .array(z.enum(['typeCounts', 'osCounts', 'timeline', 'perThousandPlays', 'filters']))
        .default(['typeCounts', 'osCounts', 'perThousandPlays']),
      bucket: z.enum(['DAY', 'WEEK', 'MONTH']).default('DAY'),
    },
    READ,
    async ({ gameId, filter, include, bucket }) => {
      const jobs: Record<string, Promise<any>> = {};
      if (include.includes('typeCounts')) jobs.typeCounts = client.op('feedbackTypeCounts', { gameId, filter }).then((d) => d.gameFeedbackTypeCounts);
      if (include.includes('osCounts')) jobs.osCounts = client.op('feedbackOsCounts', { gameId, filter }).then((d) => d.gameFeedbackOsCounts);
      if (include.includes('timeline')) jobs.timeline = client.op('feedbackTypeTimeline', { gameId, filter, bucket }).then((d) => d.gameFeedbackTypeTimelineCounts);
      if (include.includes('perThousandPlays'))
        jobs.perThousandPlays = client.op('feedbackDailyPerThousandPlays', { gameId, filter }).then((d) => d.gameFeedbackDailyCountsPerThousandPlays);
      if (include.includes('filters')) jobs.filters = client.op('feedbackFilters', { gameId }).then((d) => d.gameFeedbackFilters);
      const out: Json = {};
      for (const [k, p] of Object.entries(jobs)) out[k] = await p.catch((e: Error) => ({ error: e.message }));
      return out;
    },
  );

  tool(
    'cg_update_feedback',
    'Mark / archive feedback',
    'Marks feedback read or unread, or archives / unarchives it. Give feedbackIds, or `filter` with all: true to apply to every feedback matching the filter.',
    {
      gameId,
      action: z.enum(['read', 'unread', 'archive', 'unarchive']),
      feedbackIds: z.array(z.string()).optional(),
      all: z.boolean().default(false),
      filter: feedbackFilter,
    },
    WRITE,
    async ({ gameId, action, feedbackIds, all, filter }) => {
      if (all) {
        if (action === 'read' || action === 'unread') return client.op('feedbackBulkRead', { gameId, filter, isRead: action === 'read' });
        return client.op('feedbackBulkArchive', { gameId, filter, isArchived: action === 'archive' });
      }
      if (!feedbackIds?.length) throw new Error('Give feedbackIds, or all: true with a filter');
      const batch: Record<string, OperationKey> = {
        read: 'feedbackMarkReadBatch',
        unread: 'feedbackMarkUnreadBatch',
        archive: 'feedbackArchiveBatch',
        unarchive: 'feedbackUnarchiveBatch',
      };
      const single: Record<string, OperationKey> = { read: 'feedbackMarkRead', unread: 'feedbackMarkUnread', archive: 'feedbackArchive', unarchive: 'feedbackUnarchive' };
      if (feedbackIds.length === 1) return client.op(single[action], { gameId, feedbackId: feedbackIds[0] });
      return client.op(batch[action], { gameId, feedbackIds });
    },
  );

  tool(
    'cg_export_feedback',
    'Export feedback (CSV)',
    'Starts a CSV export of a game\'s feedback matching a filter, or with list: true shows previous exports with their status and download URL.',
    { gameId, filter: feedbackFilter, list: z.boolean().default(false) },
    WRITE,
    async ({ gameId, filter, list }) =>
      list ? (await client.op('feedbackExports', { gameId })).gameFeedbackExports : (await client.op('feedbackExport', { gameId, filter })).exportGameFeedback,
  );

  // ===== Escape hatches =====

  tool(
    'cg_graphql',
    'Raw GraphQL',
    'Runs any GraphQL query or mutation against the CrazyGames API (graph.crazygames.com) as the logged-in developer. Use cg_schema to look up types. For anything the other tools do not cover. Refuses QA results: a person does QA in the portal.',
    { query: z.string(), variables: anyObject.optional(), authenticated: z.boolean().default(true) },
    WRITE,
    async ({ query, variables, authenticated }) => {
      if (/QAResult/i.test(query) && /\bmutation\b/i.test(query))
        throw new Error(`QA results cannot be written through this server. ${QA_STOP}`);
      return client.graphql(query, variables ?? {}, undefined, authenticated);
    },
  );

  tool(
    'cg_schema',
    'Explore API schema',
    'Looks up the CrazyGames GraphQL schema: `type` prints a type with its fields/arguments/enum values; `search` lists root queries/mutations and types whose name matches (e.g. "feedback", "leaderboard"). Uses the live schema, falling back to the bundled snapshot.',
    { type: z.string().optional(), search: z.string().optional() },
    READ,
    async ({ type, search }) => {
      if (type) return describeType(type);
      if (search) return searchSchema(search);
      return 'Give `type` (e.g. "DeveloperSubmissionUpdateInput") or `search` (e.g. "artwork").';
    },
  );

}
