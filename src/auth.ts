import { chmod, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { CONFIG_DIR, CREDENTIALS_FILE, FIREBASE_API_KEY } from './config.js';

interface StoredCredentials {
  refreshToken: string;
  email?: string;
  uid?: string;
  savedAt: string;
}

interface Session {
  idToken: string;
  refreshToken: string;
  uid: string;
  email?: string;
  expiresAt: number;
}

export class AuthError extends Error {}

const IDENTITY = 'https://identitytoolkit.googleapis.com/v1';
const SECURE_TOKEN = 'https://securetoken.googleapis.com/v1/token';

/**
 * Firebase Authentication for the CrazyGames Developer Portal, over Firebase's REST API.
 * Sign-in sources, in order: an explicit login call, CRAZYGAMES_REFRESH_TOKEN, CRAZYGAMES_EMAIL +
 * CRAZYGAMES_PASSWORD, then the refresh token saved by a previous login.
 */
export class Auth {
  private session: Session | null = null;
  private pending: Promise<Session> | null = null;

  async loginWithPassword(email: string, password: string, persist = true): Promise<Session> {
    const res = await firebase(`${IDENTITY}/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`, {
      email,
      password,
      returnSecureToken: true,
    });
    const session: Session = {
      idToken: res.idToken,
      refreshToken: res.refreshToken,
      uid: res.localId,
      email: res.email,
      expiresAt: Date.now() + Number(res.expiresIn) * 1000,
    };
    this.session = session;
    if (persist) await this.save(session);
    return session;
  }

  async loginWithRefreshToken(refreshToken: string, persist = true): Promise<Session> {
    const session = await refresh(refreshToken.trim());
    this.session = session;
    if (persist) await this.save(session);
    return session;
  }

  async logout(): Promise<void> {
    this.session = null;
    await rm(CREDENTIALS_FILE, { force: true });
  }

  /** A valid Firebase ID token, refreshed when it is within 5 minutes of expiry. */
  async idToken(): Promise<string> {
    const s = this.session;
    if (s && s.expiresAt - Date.now() > 5 * 60_000) return s.idToken;
    this.pending ??= this.renew().finally(() => {
      this.pending = null;
    });
    return (await this.pending).idToken;
  }

  async status(): Promise<{ loggedIn: boolean; email?: string; uid?: string; source?: string }> {
    try {
      await this.idToken();
      return { loggedIn: true, email: this.session?.email, uid: this.session?.uid };
    } catch (e) {
      return { loggedIn: false, source: (e as Error).message };
    }
  }

  private async renew(): Promise<Session> {
    if (this.session?.refreshToken) {
      const s = await refresh(this.session.refreshToken);
      this.session = { ...s, email: s.email ?? this.session.email };
      return this.session;
    }
    const staticToken = process.env.CRAZYGAMES_ID_TOKEN;
    if (staticToken) {
      // An already-issued ID token (valid ~1 hour). For CI and tests; it cannot be refreshed.
      this.session = { idToken: staticToken, refreshToken: '', uid: decodeJwt(staticToken)?.user_id ?? 'unknown', expiresAt: Date.now() + 3600_000 };
      return this.session;
    }
    const envToken = process.env.CRAZYGAMES_REFRESH_TOKEN;
    if (envToken) return this.loginWithRefreshToken(envToken, false);
    const { CRAZYGAMES_EMAIL: email, CRAZYGAMES_PASSWORD: password } = process.env;
    if (email && password) return this.loginWithPassword(email, password, false);
    const stored = await this.load();
    if (stored) {
      const s = await refresh(stored.refreshToken);
      this.session = { ...s, email: s.email ?? stored.email };
      return this.session;
    }
    throw new AuthError(
      'Not logged in to CrazyGames. Call cg_login (email + password) or cg_login_with_refresh_token ' +
        '(for Google sign-in accounts; cg_auth_status explains how to get one), or set CRAZYGAMES_EMAIL/CRAZYGAMES_PASSWORD ' +
        'or CRAZYGAMES_REFRESH_TOKEN in the MCP server environment.',
    );
  }

  private async save(s: Session): Promise<void> {
    const data: StoredCredentials = { refreshToken: s.refreshToken, email: s.email, uid: s.uid, savedAt: new Date().toISOString() };
    await mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
    await writeFile(CREDENTIALS_FILE, JSON.stringify(data, null, 2), { mode: 0o600 });
    await chmod(CREDENTIALS_FILE, 0o600).catch(() => {});
  }

  private async load(): Promise<StoredCredentials | null> {
    try {
      return JSON.parse(await readFile(CREDENTIALS_FILE, 'utf8')) as StoredCredentials;
    } catch {
      return null;
    }
  }
}

async function refresh(refreshToken: string): Promise<Session> {
  const res = await fetch(`${SECURE_TOKEN}?key=${FIREBASE_API_KEY}`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }),
  });
  const json = (await res.json()) as Record<string, any>;
  if (!res.ok) throw new AuthError(`Firebase token refresh failed: ${json?.error?.message ?? res.status}. Log in again.`);
  const claims = decodeJwt(json.id_token);
  return {
    idToken: json.id_token,
    refreshToken: json.refresh_token,
    uid: json.user_id,
    email: claims?.email,
    expiresAt: Date.now() + Number(json.expires_in) * 1000,
  };
}

async function firebase(url: string, body: unknown): Promise<Record<string, any>> {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const json = (await res.json()) as Record<string, any>;
  if (!res.ok) {
    const msg = json?.error?.message ?? String(res.status);
    const hint =
      msg === 'INVALID_LOGIN_CREDENTIALS'
        ? ' (wrong email or password, or the account signs in with Google: use cg_login_with_refresh_token instead)'
        : '';
    throw new AuthError(`CrazyGames login failed: ${msg}${hint}`);
  }
  return json;
}

function decodeJwt(token: string): Record<string, any> | null {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

/**
 * Run in the browser console on developer.crazygames.com while logged in. Shows the Firebase refresh token in a
 * dialog to copy. It does not use DevTools' copy(): that helper is gone once the snippet awaits, which made the
 * first version fail with "copy is not defined". Reads Firebase's IndexedDB store, or local/session storage,
 * without creating an empty database when there is no login.
 */
export const REFRESH_TOKEN_SNIPPET = "(async()=>{const show=t=>{console.log('Your CrazyGames refresh token (keep it secret):');console.log(t);prompt('Copy your refresh token (Ctrl+C / Cmd+C), then paste it into crazygames-mcp:',t)};if(!/(^|\\.)crazygames\\.com$/.test(location.hostname)){console.log('Run this on https://developer.crazygames.com while logged in.');return}let u=null;for(const s of[localStorage,sessionStorage])for(let i=0;i<s.length;i++){const k=s.key(i);if(k&&k.startsWith('firebase:authUser:')){try{const v=JSON.parse(s.getItem(k));if(v&&v.stsTokenManager)u=v}catch(e){}}}if(!u&&(!indexedDB.databases||(await indexedDB.databases()).some(d=>d.name==='firebaseLocalStorageDb'))){const db=await new Promise((ok,ko)=>{const r=indexedDB.open('firebaseLocalStorageDb');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});if(db.objectStoreNames.contains('firebaseLocalStorage')){const rows=await new Promise((ok,ko)=>{const q=db.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll();q.onsuccess=()=>ok(q.result);q.onerror=()=>ko(q.error)});u=rows.map(r=>r.value).find(v=>v&&v.stsTokenManager)||null}db.close()}if(!u){console.log('No CrazyGames login found in this tab. Log in on https://developer.crazygames.com, reload the page and run this again.');return}show(u.stsTokenManager.refreshToken)})().catch(e=>console.log('Error:',(e&&e.message)||e))";
