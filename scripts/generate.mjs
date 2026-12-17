// Builds src/generated/operations.ts from:
//   schema/portal-documents.json  GraphQL documents extracted from the Developer Portal's own frontend bundle
//   EXTRA_OPERATIONS below          operations the portal builds dynamically (or not at all) but the schema exposes
// Every document is validated against schema/introspection.json; the build fails on any error,
// so a schema drift shows up here instead of as a runtime error in an agent session.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildClientSchema, parse, validate, visit, print, getNamedType, isInputObjectType, isEnumType, isNonNullType, isListType } from 'graphql';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const schema = buildClientSchema(JSON.parse(readFileSync(join(root, 'schema/introspection.json'), 'utf8')).data);
const portal = JSON.parse(readFileSync(join(root, 'schema/portal-documents.json'), 'utf8'));

// Portal operations exposed by this server (name in portal bundle -> key used in code).
const PORTAL_OPERATIONS = {
  // profile & account
  GetMyProfile: 'myProfile',
  DeveloperProfileGranularUpdate: 'profileUpdate',
  savePublicProfile: 'publicProfileUpdate',
  updateEmailPreferences: 'emailPreferencesUpdate',
  DeveloperVerifyEmail: 'verifyEmail',
  DeveloperCreate: 'developerCreate',
  GetNotice: 'notice',
  // games / submissions
  GetMySubmissions: 'mySubmissions',
  GetMySubmission: 'mySubmission',
  GetMySubmissionEligibility: 'mySubmissionEligibility',
  DeveloperGetGameDetails: 'gameDetails',
  GetGameBusiness: 'gameBusiness',
  developerSubmissionCreate: 'submissionCreate',
  developerSubmissionUpdate: 'submissionUpdate',
  DeveloperSubmissionUpdateArt: 'submissionUpdateArt',
  developerSubmissionUpdateMarketingCreatives: 'submissionUpdateMarketingCreatives',
  developerSubmissionUpdateLegalForm: 'submissionUpdateLegalForm',
  DeveloperSubmissionSubmitForApproval: 'submissionSubmitForApproval',
  DeveloperSubmissionRelease: 'submissionRelease',
  DeveloperSubmissionRestartBasicLaunch: 'submissionRestartBasicLaunch',
  DeveloperSubmissionDelete: 'submissionDelete',
  developerSubmissionAddQAResultAndNote: 'submissionAddQAResultAndNote',
  DeveloperGameBuildDelete: 'gameBuildDelete',
  createVideoThumbnail: 'videoThumbnailCreate',
  GetCategories: 'categories',
  GetTags: 'tags',
  // stats & revenue
  myGamesStats: 'myGamesStats',
  developerGetGameStats: 'gameStats',
  developerGetDailyGameStats: 'dailyGameStats',
  developerGetBasicLaunchStats: 'basicLaunchStats',
  GetMyGameRevenueBalances: 'revenueBalances',
  // artwork & experiments
  GetDeveloperGameArtwork: 'artworkVersions',
  GetDeveloperArtworkExperiments: 'artworkExperiments',
  GetDeveloperArtworkExperiment: 'artworkExperiment',
  GetDeveloperArtworkExperimentStats: 'artworkExperimentStats',
  developerCreateArtworkExperiment: 'artworkExperimentCreate',
  developerStartArtworkExperiment: 'artworkExperimentStart',
  developerStopArtworkExperiment: 'artworkExperimentStop',
  developerRevertArtworkExperimentToDraft: 'artworkExperimentRevertToDraft',
  developerPickArtworkExperimentWinner: 'artworkExperimentPickWinner',
  developerArchiveArtworkExperiment: 'artworkExperimentArchive',
  // leaderboard
  updateLeaderboardOptions: 'leaderboardOptionsUpdate',
  developerResetCurrentSeasonScores: 'leaderboardResetSeason',
  GetLeaderboardScores: 'leaderboardScores',
  GetLeaderboardSeasonStats: 'leaderboardSeasonStats',
  DeleteLeaderboardScore: 'leaderboardDeleteScore',
  ApproveFlaggedLeaderboardScore: 'leaderboardApproveFlaggedScore',
  UpdateLeaderboardFlagging: 'leaderboardFlaggingUpdate',
  // player feedback
  GetGameFeedbacks: 'feedbacks',
  GetGameFeedbackTypeCounts: 'feedbackTypeCounts',
  GetGameFeedbackOsCounts: 'feedbackOsCounts',
  GetGameFeedbackTypeTimelineCounts: 'feedbackTypeTimeline',
  GetGameFeedbackDailyCountsPerThousandPlays: 'feedbackDailyPerThousandPlays',
  GetGameFeedbackFilters: 'feedbackFilters',
  GetGameFeedbackExports: 'feedbackExports',
  GameFeedbackMarkAsRead: 'feedbackMarkRead',
  GameFeedbackMarkAsUnread: 'feedbackMarkUnread',
  GameFeedbackArchive: 'feedbackArchive',
  GameFeedbackUnarchive: 'feedbackUnarchive',
  GameFeedbackMarkAsReadBatch: 'feedbackMarkReadBatch',
  GameFeedbackMarkAsUnreadBatch: 'feedbackMarkUnreadBatch',
  GameFeedbackArchiveBatch: 'feedbackArchiveBatch',
  GameFeedbackUnarchiveBatch: 'feedbackUnarchiveBatch',
  GameFeedbackBulkUpdateReadStatus: 'feedbackBulkRead',
  GameFeedbackBulkUpdateArchivedStatus: 'feedbackBulkArchive',
  // dashboard preferences
  GetDeveloperPreferences: 'developerPreferences',
  SaveDeveloperPreferences: 'developerPreferencesSave',
  // payouts
  GetTipaltiIframeUrls: 'tipaltiIframeUrls',
  GetTipaltiUserData: 'tipaltiUserData',
};

// Operations the portal does not ship a document for (or ships a smaller one), validated like the rest.
// A selection set of just __typename is expanded to the type's fields at generation time.
const EXTRA_OPERATIONS = {
  feedbackExport: `mutation FeedbackExport($gameId: Int!, $filter: GameFeedbackFilterInput!) { exportGameFeedback(gameId: $gameId, filter: $filter) { __typename } }`,
  statsFreshness: `query StatsFreshness { statsFreshness { __typename } }`,
};

// Selection sets that only say __typename are expanded to every scalar/enum field (one level, then
// one level of nested objects), so the extra operations return real data without hand-maintaining fields.
function expandTypename(doc) {
  const typeInfoStack = [];
  return visit(doc, {
    SelectionSet: {
      leave(node, _k, parent, _p, ancestors) {
        const onlyTypename = node.selections.length === 1 && node.selections[0].kind === 'Field' && node.selections[0].name.value === '__typename';
        if (!onlyTypename || !parent || parent.kind !== 'Field') return undefined;
        const type = resolveFieldType(ancestors.concat([parent]));
        if (!type) return undefined;
        return parse(`{ ${selectionFor(type, 2)} }`).definitions[0].selectionSet;
      },
    },
  });
  function resolveFieldType(path) {
    // walk from the operation root following field names
    const op = path.find((n) => n && n.kind === 'OperationDefinition');
    let type = op.operation === 'mutation' ? schema.getMutationType() : schema.getQueryType();
    for (const n of path) {
      if (n && n.kind === 'Field' && n !== op) {
        const f = getNamedType(type).getFields?.()[n.name.value];
        if (!f) return null;
        type = f.type;
      }
    }
    return getNamedType(type);
  }
}

function selectionFor(type, depth) {
  if (!type.getFields) {
    // union / interface without fields: fall back to inline fragments of possible types
    if (schema.isAbstractType?.(type) || type.getTypes) {
      const types = schema.getPossibleTypes(type);
      return '__typename ' + types.map((t) => `... on ${t.name} { ${selectionFor(t, depth)} }`).join(' ');
    }
    return '__typename';
  }
  const parts = [];
  for (const f of Object.values(type.getFields())) {
    if (f.args.some((a) => isNonNullType(a.type))) continue;
    const named = getNamedType(f.type);
    if (!named.getFields && !named.getTypes) parts.push(f.name);
    else if (depth > 1) {
      const inner = selectionFor(named, depth - 1);
      if (inner && inner !== '__typename') parts.push(`${f.name} { ${inner} }`);
    }
  }
  return parts.length ? parts.join(' ') : '__typename';
}

function fragmentDeps(source, seen = new Set()) {
  for (const m of source.matchAll(/\.\.\.\s*([A-Za-z0-9_]+)/g)) {
    const name = m[1];
    if (name === 'on' || seen.has(name)) continue;
    const frag = portal.fragment[name];
    if (!frag) throw new Error(`fragment ${name} not found`);
    seen.add(name);
    fragmentDeps(frag, seen);
  }
  return seen;
}

function typeString(t) {
  if (isNonNullType(t)) return typeString(t.ofType) + '!';
  if (isListType(t)) return '[' + typeString(t.ofType) + ']';
  return t.name;
}

// Compact one-line signatures of input objects and enums reachable from an operation's variables.
function inputSignatures(doc) {
  const out = {};
  const walk = (t) => {
    const named = getNamedType(t);
    if (out[named.name]) return;
    if (isInputObjectType(named)) {
      const fields = Object.values(named.getFields());
      out[named.name] = `{ ${fields.map((f) => `${f.name}: ${typeString(f.type)}`).join(', ')} }`;
      fields.forEach((f) => walk(f.type));
    } else if (isEnumType(named)) {
      out[named.name] = named.getValues().map((v) => v.name).join(' | ');
    }
  };
  for (const def of doc.definitions) {
    if (def.kind !== 'OperationDefinition') continue;
    for (const v of def.variableDefinitions ?? []) {
      walk(schema.getType(nameOfTypeNode(v.type)));
    }
  }
  return out;
}
function nameOfTypeNode(n) { return n.kind === 'NamedType' ? n.name.value : nameOfTypeNode(n.type); }

const operations = {};
const errors = [];
const add = (key, source) => {
  const frags = [...fragmentDeps(source)].map((n) => portal.fragment[n]);
  let doc;
  try {
    doc = parse([source, ...frags].join('\n'));
  } catch (e) {
    errors.push(`${key}: parse error ${e.message}`);
    return;
  }
  doc = expandTypename(doc);
  const errs = validate(schema, doc);
  if (errs.length) errors.push(`${key}: ${errs.map((e) => e.message).join('; ')}`);
  const op = doc.definitions.find((d) => d.kind === 'OperationDefinition');
  operations[key] = {
    kind: op.operation,
    name: op.name?.value,
    document: print(doc),
    inputs: inputSignatures(doc),
  };
};

for (const [portalName, key] of Object.entries(PORTAL_OPERATIONS)) {
  const src = portal.query[portalName] ?? portal.mutation[portalName];
  if (!src) { errors.push(`${key}: portal operation ${portalName} not found`); continue; }
  add(key, src);
}
for (const [key, src] of Object.entries(EXTRA_OPERATIONS)) add(key, src);

if (errors.length) {
  console.error('GraphQL validation failed:\n' + errors.join('\n'));
  process.exit(1);
}

const outFile = join(root, 'src/generated/operations.ts');
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(
  outFile,
  `// Generated by scripts/generate.mjs from the CrazyGames Developer Portal's own GraphQL documents. Do not edit.\n` +
    `export interface Operation { kind: 'query' | 'mutation'; name: string; document: string; inputs: Record<string, string> }\n` +
    `export const OPERATIONS = ${JSON.stringify(operations, null, 2)} as const satisfies Record<string, Operation>;\n` +
    `export type OperationKey = keyof typeof OPERATIONS;\n`,
);
console.log(`generated ${Object.keys(operations).length} validated operations -> ${outFile}`);
