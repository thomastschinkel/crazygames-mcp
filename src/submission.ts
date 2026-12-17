/**
 * The portal's developerSubmissionUpdate replaces the whole submission and requires every field.
 * These helpers rebuild that input from the current submission exactly as the portal's form does
 * (see its baseForm/detailsForm mapping), so an agent can send only the fields it wants to change.
 */

const UPDATE_FIELDS = new Set([
  'gameFiles', 'gameName', 'categoryId', 'tagIds', 'description', 'controls', 'gameLoaderType', 'fullscreen',
  'isIOSFriendly', 'isAndroidFriendly', 'orientation', 'marketingCreativesUrl', 'steamStoreLink', 'appStoreLink',
  'playStoreLink', 'iframeLink', 'unitySaveFileNames', 'apsDetail', 'playStoreDownloads', 'appStoreDownloads',
  'steamDownloads', 'hasIAP', 'hasLeaderboard', 'leaderboardGuide', 'leaderboardOptions', 'isChromebookFriendly',
  'platformAudioMuteSupported', 'multiplayerOptions', 'gameJamId', 'updateStep', 'allowEmbed', 'toolsUsed', 'toolsUsedOther',
]);

const DETAIL_FIELDS = new Set([
  'categoryId', 'tagIds', 'description', 'controls', 'marketingCreativesUrl', 'steamStoreLink', 'appStoreLink',
  'playStoreLink', 'playStoreDownloads', 'appStoreDownloads', 'steamDownloads', 'allowEmbed', 'toolsUsed', 'toolsUsedOther',
]);

export function latestBuild(submission: any): any | undefined {
  const builds = [...(submission?.gameBuilds ?? [])];
  builds.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return builds[0];
}

export function buildUpdateInput(submission: any, changes: Record<string, unknown>, updateStep?: string) {
  const unknown = Object.keys(changes).filter((k) => !UPDATE_FIELDS.has(k));
  if (unknown.length) {
    throw new Error(`Unknown field(s) for developerSubmissionUpdate: ${unknown.join(', ')}. Allowed: ${[...UPDATE_FIELDS].join(', ')}`);
  }
  const build = latestBuild(submission) ?? {};
  const loaderType = (changes.gameLoaderType as string) ?? build.loaderType;
  let loaderConfig: any = {};
  try {
    loaderConfig = JSON.parse(build.loaderConfigJson ?? '{}');
  } catch {
    /* ignore */
  }
  const isIOS = !!build.iosFriendly;
  const isAndroid = !!build.androidFriendly;
  const guide = (submission.game?.leaderboardGuide ?? []).find((e: any) => e.locale === 'en_US')?.text ?? null;
  const saveName = build.unityConfig?.saveFileNames?.[0];

  const current: Record<string, unknown> = {
    id: submission.id,
    gameName: submission.gameName,
    gameLoaderType: build.loaderType,
    fullscreen: build.fullscreen ?? 'SUPPORTED',
    isIOSFriendly: isIOS,
    isAndroidFriendly: isAndroid,
    orientation: (isIOS || isAndroid) && build.mobileOrientation ? build.mobileOrientation : null,
    gameFiles:
      build.loaderType !== 'iframe' ? (build.files ?? []).map((f: any) => ({ path: f.fileName, size: f.size, uploadId: f.uploadFileId })) : [],
    iframeLink: build.loaderType === 'iframe' ? (loaderConfig.url ?? undefined) : undefined,
    unitySaveFileNames: saveName ? [saveName] : undefined,
    apsDetail: { progressType: build.apsConfig?.progressType ?? 'UNKNOWN' },
    hasIAP: !!build.hasIap,
    hasLeaderboard: !!build.hasLeaderboard,
    leaderboardOptions: submission.game?.rawLeaderboardOptions ?? null,
    leaderboardGuide: guide,
    isChromebookFriendly: !!build.chromebookFriendly,
    platformAudioMuteSupported: !!build.platformAudioMuteSupported,
    multiplayerOptions: stripTypename(submission.multiplayerOptions) ?? undefined,
    gameJamId: submission.gameJamId ?? undefined,
    // details
    description: submission.description ?? undefined,
    controls: submission.controls ?? undefined,
    marketingCreativesUrl: submission.marketingCreativesUrl ?? undefined,
    playStoreLink: submission.playStoreLink ?? undefined,
    appStoreLink: submission.appStoreLink ?? undefined,
    steamStoreLink: submission.steamStoreLink ?? undefined,
    categoryId: submission.categoryId ?? undefined,
    tagIds: submission.tagIds ?? undefined,
    playStoreDownloads: submission.playStoreDownloads ?? undefined,
    appStoreDownloads: submission.appStoreDownloads ?? undefined,
    steamDownloads: submission.steamDownloads ?? undefined,
    allowEmbed: !!build.allowEmbed,
    toolsUsed: submission.toolsUsed ?? undefined,
    toolsUsedOther: submission.toolsUsedOther ?? undefined,
  };

  const merged: Record<string, unknown> = { ...current, ...changes, id: submission.id };
  if (loaderType === 'iframe') merged.gameFiles = changes.gameFiles ?? [];
  if (!merged.isIOSFriendly && !merged.isAndroidFriendly) merged.orientation = null;
  merged.updateStep = updateStep ?? changes.updateStep ?? defaultUpdateStep(submission, changes);
  for (const k of Object.keys(merged)) if (merged[k] === undefined) delete merged[k];
  return merged;
}

/** Drafts are edited in two steps (baseInfo, then details); anything past draft is edited with fullEdit. */
function defaultUpdateStep(submission: any, changes: Record<string, unknown>): string {
  if (submission.status !== 'DRAFT') return 'fullEdit';
  const touchesDetails = Object.keys(changes).some((k) => DETAIL_FIELDS.has(k));
  return touchesDetails || submission.categoryId ? 'details' : 'baseInfo';
}

export function stripTypename<T>(value: T): T {
  if (Array.isArray(value)) return value.map(stripTypename) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) if (k !== '__typename') out[k] = stripTypename(v);
    return out as T;
  }
  return value;
}

/** Current covers of the newest artwork version, as GameCoverWithUploadedFileInput entries. */
export function currentCovers(submission: any): Array<{ size: string; uploadedFile: { path: string; size: number; uploadId: string } }> {
  const versions = [...(submission.artworkVersions ?? [])].filter((v: any) => !v.isVariant);
  versions.sort((a: any, b: any) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const covers = versions[0]?.covers ?? {};
  const out = [];
  for (const [size, key] of [['16x9', 'cover16x9'], ['2x3', 'cover2x3'], ['1x1', 'cover1x1']] as const) {
    const c = covers[key];
    if (c?.uploadId) out.push({ size, uploadedFile: { path: c.path, size: c.size ?? 0, uploadId: c.uploadId } });
  }
  return out;
}

export function currentVideos(submission: any): Record<string, string | undefined> | null {
  const versions = [...(submission.artworkVersions ?? [])].filter((v: any) => !v.isVariant);
  versions.sort((a: any, b: any) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const v = versions[0]?.videos;
  if (!v) return null;
  return {
    videoOriginal: v.landscape?.original ?? undefined,
    videoThumbnail: v.landscape?.thumbnail ?? undefined,
    portraitVideoOriginal: v.portrait?.original ?? undefined,
    portraitVideoThumbnail: v.portrait?.thumbnail ?? undefined,
  };
}
