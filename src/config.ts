import { homedir } from 'node:os';
import { join } from 'node:path';

/** Production endpoints used by developer.crazygames.com. */
export const GRAPH_URL = process.env.CRAZYGAMES_GRAPH_URL ?? 'https://graph.crazygames.com';
export const GRAPHQL_URL = `${GRAPH_URL}/graphql`;
export const UPLOAD_URL = `${GRAPH_URL}/upload`;
export const PRESIGN_URL = `${GRAPH_URL}/upload/request-presigned-url`;
export const PRESIGN_CHECK_URL = `${GRAPH_URL}/upload/check-presigned-url-upload`;
export const PORTAL_URL = 'https://developer.crazygames.com';
/** The QA preview runs on the main site: ${PREVIEW_BASE}/<submissionId>?gameBuildId=…&qaTool=true&role=developer */
export const PREVIEW_BASE = 'https://www.crazygames.com/preview';

/**
 * The Developer Portal signs in with Firebase Authentication. This is the portal's public web API key
 * (it ships in the portal's JavaScript and only identifies the Firebase project; it grants nothing by itself).
 */
export const FIREBASE_API_KEY = process.env.CRAZYGAMES_FIREBASE_API_KEY ?? 'AIzaSyAcnWHv0-RhlmU5ONOXzOSP0Q6ORQEMrNg';

/** Where the refresh token is kept between sessions (file mode 0600). */
export const CONFIG_DIR =
  process.env.CRAZYGAMES_MCP_CONFIG_DIR ??
  join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), 'crazygames-mcp');
export const CREDENTIALS_FILE = join(CONFIG_DIR, 'credentials.json');

/** Game engines ("loader types") the portal offers to developers. */
export const LOADER_TYPES = [
  'html5',
  'unity6',
  'unity2023',
  'unity2022',
  'unity2021',
  'unity2020',
  'unity2019',
  'unity2018',
  'unity2017',
  'godot',
  'defold',
  'gamemaker',
  'gdevelop',
  'cocos',
  'playcanvas',
  'unreal',
  'construct',
  'layaair',
  'iframe',
] as const;

export const COVER_SIZES = ['16x9', '2x3', '1x1'] as const;
export type CoverSize = (typeof COVER_SIZES)[number];
