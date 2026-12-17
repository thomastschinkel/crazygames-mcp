import { readdir, readFile, stat } from 'node:fs/promises';
import { join, basename } from 'node:path';

/**
 * The QA checklist of the Developer Portal, mirrored from its code (the "QA Results" page shown after the preview).
 * `basic` checks apply to every submission, `full` checks only to Full Launch. Automatic checks are derived from
 * measurements; manual checks are answered by the developer (here: the agent, after the person played the preview).
 */
export interface QaCtx {
  isFullLaunch: boolean;
  isMultiplayer: boolean;
  isMobileFriendly: boolean;
  hasIap: boolean;
  progressSaveType?: string | null;
  sdkInitialized: boolean;
  detected: string[];
  loaderType: string;
  initialLoadSizeBytes?: number | null;
  totalSizeBytes?: number | null;
  loadTimeSeconds?: number | null;
  usesCustomBuild?: boolean | null;
}

type Value = boolean | null | string;
interface Check {
  key: string;
  label: string;
  type: 'automatic' | 'manual';
  group?: 'multiplayer' | 'ads' | 'account' | 'iap';
  applicable?: (c: QaCtx) => boolean;
  auto?: (c: QaCtx) => Value;
  /** Values the portal accepts for this check (default: true, false, or null for "not available"). */
  values?: string[];
  passing?: (v: Value) => boolean;
}

/** The portal's SDKFunctionalityName enum. */
export const SDK_FUNCTIONS = [
  'requestMidgameAd', 'requestRewardedAd', 'requestBanner', 'requestResponsiveBanner', 'clearBanner', 'clearAllBanners',
  'happytime', 'gameplayStart', 'gameplayStop', 'loadingStart', 'loadingStop', 'inviteLink', 'showInviteButton', 'hideInviteButton',
  'updateMultiplayerRoomData', 'joinRoomListener', 'audioChanged', 'reportGameCompletedPercentage', 'showAuthPrompt',
  'showAccountLinkPrompt', 'getUser', 'getUserToken', 'getXsollaUserToken', 'authListener', 'submitScore', 'clear', 'getItem',
  'removeItem', 'setItem', 'trackOrder', 'dailyEvent', 'showDailyPrompt', 'hideDailyPrompt', 'getDailyState', 'completeDailyPuzzle',
  'addDailyFreeze', 'repairDailyStreak', 'getDailyGuestId',
];

const MAX_DOWNLOAD_MB = 50;
const MAX_LOAD_SECONDS = 20;
const AD_FUNCTIONS = ['requestMidgameAd', 'requestRewardedAd', 'requestBanner', 'requestResponsiveBanner', 'clearBanner', 'clearAllBanners'];
const MUTE_ENGINES = ['html5', 'unity2020', 'unity2021', 'unity2022', 'unity2023', 'unity6', 'construct', 'cocos', 'godot', 'gamemaker'];
const CUSTOM_BUILD_LOADERS = ['unity2020', 'unity2021', 'unity2022', 'unity2023', 'unity6'];
const has = (c: QaCtx, f: string) => c.detected.includes(f);
const yesOrNull = (b: boolean) => (b ? true : null);

export const BASIC_CHECKS: Check[] = [
  {
    key: 'initialDownloadSize', label: `Initial download size <${MAX_DOWNLOAD_MB}MB`, type: 'automatic',
    applicable: (c) => c.loaderType !== 'iframe',
    auto: (c) => {
      const lim = MAX_DOWNLOAD_MB * 1024 * 1024;
      if (c.initialLoadSizeBytes) return c.initialLoadSizeBytes < lim;
      return c.totalSizeBytes ? c.totalSizeBytes < lim : null;
    },
  },
  {
    key: 'initialLoadTime', label: `Load time <${MAX_LOAD_SECONDS}s`, type: 'automatic',
    applicable: (c) => c.loaderType === 'iframe',
    auto: (c) => (c.loadTimeSeconds && c.loadTimeSeconds > 0 ? c.loadTimeSeconds < MAX_LOAD_SECONDS : null),
  },
  { key: 'gameplayStart', label: 'First gameplay start (SDK gameplayStart called)', type: 'automatic', applicable: (c) => c.sdkInitialized, auto: (c) => has(c, 'gameplayStart') },
  { key: 'firstGameplayStart', label: 'First gameplay start implemented correctly (when the player first lands in a playable state)', type: 'manual', applicable: (c) => c.sdkInitialized },
  { key: 'gameplayChecks', label: 'Complies with the gameplay requirements (https://docs.crazygames.com/requirements/gameplay/)', type: 'manual' },
  { key: 'runsOnCrazyGamesDomains', label: 'Runs on all CrazyGames domains (no sitelock / frame-ancestors blocking them)', type: 'manual' },
  { key: 'chromeEdgeFriendly', label: 'Works on Chrome and Edge', type: 'manual' },
  { key: 'mobileFriendly', label: 'Plays smoothly on mobile devices', type: 'manual', applicable: (c) => c.isMobileFriendly },
  { key: 'noExternalAds', label: 'No external ads (only ads through the CrazyGames SDK)', type: 'manual' },
  { key: 'noExternalLogin', label: 'No external login options (Facebook, Google, email…)', type: 'manual' },
  { key: 'usesUpdateMultiplerRoomData', label: 'Game updates multiplayer room data', type: 'automatic', group: 'multiplayer', auto: (c) => yesOrNull(has(c, 'updateMultiplayerRoomData')) },
  { key: 'joinRoomListenerUsed', label: 'Room join listener used', type: 'automatic', group: 'multiplayer', auto: (c) => yesOrNull(has(c, 'joinRoomListener')) },
  { key: 'inviteLinkFunctionalityUsed', label: 'inviteLink used', type: 'automatic', group: 'multiplayer', auto: (c) => yesOrNull(has(c, 'inviteLink')) },
  { key: 'inviteButtonFunctionalityUsed', label: 'InviteButton used (deprecated)', type: 'automatic', group: 'multiplayer', auto: (c) => yesOrNull(has(c, 'showInviteButton')) },
  { key: 'inviteButtonUsedCorrectly', label: 'Invite button used correctly (deprecated)', type: 'manual', group: 'multiplayer' },
  { key: 'isInstantMultiplayerSupported', label: 'Instant multiplayer supported for the party leader (players joining by link go straight to gameplay or a lobby)', type: 'manual', group: 'multiplayer' },
  { key: 'friendInvitationFlows', label: 'Friend invitation flows work as expected', type: 'manual', group: 'multiplayer' },
  { key: 'retainsFriendsInLobby', label: 'Keeps friends together in a lobby at the end of a round', type: 'manual', group: 'multiplayer' },
  {
    key: 'hasChat', label: 'Chat: "filtered" (with filter/moderation), "unmoderated", or "none"', type: 'manual', group: 'multiplayer',
    values: ['filtered', 'unmoderated', 'none'], passing: (v) => v === 'filtered' || v === 'none',
  },
  { key: 'supportsDisableChat', label: "Supports the SDK's disableChat", type: 'manual', group: 'multiplayer' },
  { key: 'mentionsTermsAndPrivacy', label: 'In-game mention of Terms & Conditions and/or Privacy Policy (null if not applicable)', type: 'manual' },
];

export const FULL_CHECKS: Check[] = [
  { key: 'startsAndStopsGameplay', label: 'Gameplay start/stop events correct (besides the first start)', type: 'manual' },
  { key: 'landsUserInGameplay', label: 'Lands new players directly in gameplay (no menus first)', type: 'manual' },
  { key: 'savesAndLoadsProgress', label: 'Saves and loads progress correctly', type: 'manual' },
  { key: 'chromebookFriendly', label: 'Works on a Chromebook with 4GB RAM', type: 'manual' },
  {
    key: 'audioChanged', label: 'Mute audio support (reacts to the SDK mute setting)', type: 'automatic',
    auto: (c) => (MUTE_ENGINES.includes(c.loaderType) ? has(c, 'audioChanged') : yesOrNull(has(c, 'audioChanged'))),
  },
  { key: 'adheresToAdsRequirements', label: 'Adheres to the ads requirements', type: 'manual', group: 'ads' },
  { key: 'midgameAd', label: 'Midgame ad detected', type: 'automatic', group: 'ads', auto: (c) => yesOrNull(has(c, 'requestMidgameAd')) },
  { key: 'rewardedAd', label: 'Rewarded ad detected', type: 'automatic', group: 'ads', auto: (c) => yesOrNull(has(c, 'requestRewardedAd')) },
  { key: 'banner', label: 'Banner detected', type: 'automatic', group: 'ads', auto: (c) => yesOrNull(has(c, 'requestBanner') || has(c, 'requestResponsiveBanner')) },
  { key: 'adsPlacedCorrectly', label: 'Ads placed according to the requirements', type: 'manual', group: 'ads' },
  { key: 'adBlockSupported', label: 'Game still runs with an ad blocker', type: 'manual', group: 'ads' },
  { key: 'progressLinkedToCzyAccount', label: 'Progress linked to the CrazyGames account', type: 'manual', group: 'account' },
  { key: 'useCzyUsernameAndAvatar', label: 'Uses the CrazyGames username & avatar (null if not applicable)', type: 'manual', group: 'account' },
  { key: 'automaticLogicCzyUsers', label: 'Automatic login for CrazyGames users (getUserToken)', type: 'manual', group: 'account', applicable: (c) => c.progressSaveType === 'INGAMEAUTOLOGIN' },
  { key: 'getXsollaUserToken', label: 'Requested Xsolla user token', type: 'automatic', group: 'iap', auto: (c) => yesOrNull(has(c, 'getXsollaUserToken')) },
  { key: 'IAPWorksCorrectly', label: 'In-game purchases work correctly', type: 'manual', group: 'iap' },
  { key: 'usesUnityCustomBuild', label: 'Uses the Unity custom build script', type: 'automatic', applicable: (c) => CUSTOM_BUILD_LOADERS.includes(c.loaderType), auto: (c) => c.usesCustomBuild ?? null },
  { key: 'submitScore', label: 'Submits leaderboard scores', type: 'automatic', auto: (c) => yesOrNull(has(c, 'submitScore')) },
];

const GROUP_APPLIES: Record<string, (c: QaCtx) => boolean> = {
  iap: (c) => c.hasIap,
  multiplayer: (c) => c.isMultiplayer,
  ads: (c) => AD_FUNCTIONS.some((f) => c.detected.includes(f)),
};

export function applicableChecks(c: QaCtx): Check[] {
  return (c.isFullLaunch ? [...BASIC_CHECKS, ...FULL_CHECKS] : BASIC_CHECKS).filter(
    (k) => (k.group ? (GROUP_APPLIES[k.group]?.(c) ?? true) : true) && (k.applicable?.(c) ?? true),
  );
}

const ALL_KEYS = new Set([...BASIC_CHECKS, ...FULL_CHECKS].map((k) => k.key));

/** Builds the DeveloperQAResultInput the way the portal's QA page does, from measurements plus answers. */
export function buildQaResult(c: QaCtx, answers: Record<string, Value>, adScenario: string) {
  const unknown = Object.keys(answers).filter((k) => !ALL_KEYS.has(k));
  if (unknown.length) throw new Error(`Unknown QA check(s): ${unknown.join(', ')}. Known: ${[...ALL_KEYS].join(', ')}`);
  const applicable = applicableChecks(c);
  const missing = applicable.filter((k) => k.type === 'manual' && answers[k.key] === undefined);
  for (const k of applicable) {
    const v = answers[k.key];
    if (v === undefined) continue;
    if (k.values ? typeof v !== 'string' || !k.values.includes(v) : !(typeof v === 'boolean' || v === null))
      throw new Error(`QA check ${k.key} must be ${k.values ? k.values.map((x) => `"${x}"`).join(' / ') : 'true, false or null'}`);
  }
  const fill = (checks: Check[], enabled: boolean) => {
    const out: Record<string, Value> = {};
    for (const k of checks) {
      if (!enabled || !applicable.includes(k)) out[k.key] = null;
      else if (answers[k.key] !== undefined) out[k.key] = answers[k.key];
      else out[k.key] = k.auto ? k.auto(c) : null;
    }
    return out;
  };
  const basicRequirements = fill(BASIC_CHECKS, true);
  const fullRequirements = fill(FULL_CHECKS, c.isFullLaunch);
  const rows = applicable.map((k) => {
    const v = k.key in basicRequirements ? basicRequirements[k.key] : fullRequirements[k.key];
    const pass = (k.passing ?? ((x: Value) => x === true || x === null))(v);
    return { key: k.key, check: k.label, type: k.type, value: v === null ? 'n/a' : v, ok: pass };
  });
  return {
    qaResult: {
      detectedSDKFunctionality: c.detected,
      basicRequirements,
      fullRequirements,
      adScenario,
      SDKImplemented: c.detected.length > 0,
      ...(c.initialLoadSizeBytes ? { initialLoadSizeBytes: Math.round(c.initialLoadSizeBytes) } : {}),
      ...(c.loadTimeSeconds ? { loadTimeSeconds: c.loadTimeSeconds } : {}),
    },
    checklist: rows,
    missing: missing.map((k) => ({ key: k.key, check: k.label, ...(k.values ? { values: k.values } : {}) })),
    failing: rows.filter((r) => !r.ok).map((r) => r.key),
  };
}

// ---------- static SDK scan of a local build ----------

const SDK_CALLS: [string, RegExp][] = [
  ['gameplayStart', /\.gameplayStart\s*\(/],
  ['gameplayStop', /\.gameplayStop\s*\(/],
  ['loadingStart', /\.loadingStart\s*\(/],
  ['loadingStop', /\.loadingStop\s*\(/],
  ['happytime', /\.happytime\s*\(/],
  ['requestBanner', /\.requestBanner\s*\(/],
  ['requestResponsiveBanner', /\.requestResponsiveBanner\s*\(/],
  ['clearBanner', /\.clearBanner\s*\(/],
  ['clearAllBanners', /\.clearAllBanners\s*\(/],
  ['inviteLink', /\.inviteLink\s*\(/],
  ['showInviteButton', /\.showInviteButton\s*\(/],
  ['hideInviteButton', /\.hideInviteButton\s*\(/],
  ['updateMultiplayerRoomData', /\.updateMultiplayerRoomData\s*\(/],
  ['joinRoomListener', /\.addJoinRoomListener\s*\(/],
  ['audioChanged', /\.addSettingsChangeListener\s*\(/],
  ['getUser', /\.user\.getUser\s*\(|\bgetUser\s*\(\s*\)\s*\.then|await\s+[\w$.]*\.getUser\s*\(/],
  ['getUserToken', /\.getUserToken\s*\(/],
  ['getXsollaUserToken', /\.getXsollaUserToken\s*\(/],
  ['showAuthPrompt', /\.showAuthPrompt\s*\(/],
  ['showAccountLinkPrompt', /\.showAccountLinkPrompt\s*\(/],
  ['authListener', /\.addAuthListener\s*\(/],
  ['submitScore', /\.submitScore\s*\(/],
  ['setItem', /\.data\.setItem\s*\(/],
  ['getItem', /\.data\.getItem\s*\(/],
  ['removeItem', /\.data\.removeItem\s*\(/],
  ['clear', /\.data\.clear\s*\(/],
];
const SDK_URL = 'sdk.crazygames.com/crazygames-sdk-v3.js';

export interface SdkScan {
  detectedSDKFunctionality: string[];
  sdkLoadedFromUs: boolean | null;
  scannedFiles: number;
  note: string;
}

/**
 * Looks for CrazyGames SDK calls in a local web build. This approximates what the QA preview records at runtime:
 * it finds calls present in the code, not whether they run. Unity builds are not scanned (their framework.js
 * contains every SDK binding whether used or not).
 */
export async function scanBuildForSdk(path: string): Promise<SdkScan> {
  const files: string[] = [];
  const st = await stat(path);
  if (st.isFile()) {
    if (!/\.(html?|m?js)$/i.test(path)) throw new Error('buildPath for the SDK scan must be a folder or an .html/.js file (unzip archives first)');
    files.push(path);
  } else {
    const walk = async (dir: string, depth: number) => {
      if (depth > 8) return;
      for (const e of await readdir(dir, { withFileTypes: true })) {
        if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
        const p = join(dir, e.name);
        if (e.isDirectory()) await walk(p, depth + 1);
        else if (/\.(html?|m?js)$/i.test(e.name)) files.push(p);
      }
    };
    await walk(path, 0);
  }
  if (files.some((f) => /\.framework\.js$|UnityLoader\.js$/i.test(f)))
    return { detectedSDKFunctionality: [], sdkLoadedFromUs: null, scannedFiles: 0, note: 'Unity build: not scanned. Pass detectedSDKFunctionality with the SDK functions the game calls.' };

  const found = new Set<string>();
  let usesSdk = false;
  let loadedFromUs = false;
  let bundledSdk = false;
  let scanned = 0;
  for (const f of files) {
    if ((await stat(f)).size > 40 * 1024 * 1024) continue;
    const text = await readFile(f, 'utf8');
    scanned++;
    if (/crazygames-sdk/i.test(basename(f))) {
      bundledSdk = true;
      continue;
    }
    if (text.includes(SDK_URL)) loadedFromUs = true;
    if (!/CrazyGames|crazygames-sdk|CrazySDK/.test(text)) continue;
    usesSdk = true;
    for (const [name, re] of SDK_CALLS) if (re.test(text)) found.add(name);
    if (/\.requestAd\s*\(/.test(text)) {
      if (/\.requestAd\s*\(\s*['"`]midgame|['"`]midgame['"`]/.test(text)) found.add('requestMidgameAd');
      if (/\.requestAd\s*\(\s*['"`]rewarded|['"`]rewarded['"`]/.test(text)) found.add('requestRewardedAd');
    }
  }
  return {
    detectedSDKFunctionality: [...found].sort(),
    sdkLoadedFromUs: loadedFromUs ? true : bundledSdk || usesSdk ? false : null,
    scannedFiles: scanned,
    note: usesSdk
      ? 'Found in the code (static scan): calls that never run in practice are still listed; remove them with detectedSDKFunctionality if so.'
      : 'No CrazyGames SDK usage found in the build.',
  };
}
