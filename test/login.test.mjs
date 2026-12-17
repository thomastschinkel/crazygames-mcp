// The browser console snippet (run against a fake IndexedDB) and the local login page of `crazygames-mcp login`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import 'fake-indexeddb/auto';
import { REFRESH_TOKEN_SNIPPET } from '../dist/auth.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

class Store {
  constructor() { this.m = new Map(); }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.get(k) ?? null; }
  setItem(k, v) { this.m.set(k, String(v)); }
}

async function runSnippet({ host = 'developer.crazygames.com', idb = null, ls = null } = {}) {
  globalThis.location = { hostname: host };
  globalThis.localStorage = new Store();
  globalThis.sessionStorage = new Store();
  let prompted = null;
  globalThis.prompt = (_m, v) => { prompted = v; };
  const logs = [];
  const orig = console.log;
  console.log = (...a) => logs.push(a.join(' '));
  for (const d of await indexedDB.databases()) await new Promise((r) => { const q = indexedDB.deleteDatabase(d.name); q.onsuccess = q.onerror = r; });
  if (idb) {
    const db = await new Promise((r) => { const q = indexedDB.open('firebaseLocalStorageDb', 1); q.onupgradeneeded = () => q.result.createObjectStore('firebaseLocalStorage', { keyPath: 'fbase_key' }); q.onsuccess = () => r(q.result); });
    await new Promise((r) => { const t = db.transaction('firebaseLocalStorage', 'readwrite'); t.objectStore('firebaseLocalStorage').put({ fbase_key: 'firebase:authUser:K:[DEFAULT]', value: idb }); t.oncomplete = r; });
    db.close();
  }
  if (ls) localStorage.setItem('firebase:authUser:K:[DEFAULT]', JSON.stringify(ls));
  try {
    await (0, eval)(REFRESH_TOKEN_SNIPPET);
    await new Promise((r) => setTimeout(r, 30));
  } finally {
    console.log = orig;
  }
  return { prompted, logs, dbs: (await indexedDB.databases()).map((d) => d.name) };
}

test('snippet never uses DevTools copy(), which Chrome removes after an await', () => {
  assert.doesNotMatch(REFRESH_TOKEN_SNIPPET, /\bcopy\(/);
});

test('snippet finds the token in IndexedDB and shows it in a dialog', async () => {
  const r = await runSnippet({ idb: { email: 'a@b.c', stsTokenManager: { refreshToken: 'RT1' } } });
  assert.equal(r.prompted, 'RT1');
});

test('snippet falls back to localStorage', async () => {
  const r = await runSnippet({ ls: { stsTokenManager: { refreshToken: 'RT2' } } });
  assert.equal(r.prompted, 'RT2');
});

test('snippet explains when not logged in and creates no empty database', async () => {
  const r = await runSnippet();
  assert.equal(r.prompted, null);
  assert.match(r.logs.join('\n'), /No CrazyGames login found/);
  assert.deepEqual(r.dbs, []);
});

test('snippet refuses to run on another site', async () => {
  const r = await runSnippet({ host: 'example.com', idb: { stsTokenManager: { refreshToken: 'X' } } });
  assert.equal(r.prompted, null);
  assert.match(r.logs.join('\n'), /developer\.crazygames\.com/);
});

test('`crazygames-mcp login` serves a local page without a terminal and reports login errors', { skip: !!process.env.OFFLINE }, async () => {
  const child = spawn(process.execPath, [join(root, 'dist/index.js'), 'login', '--no-browser'], {
    env: { PATH: process.env.PATH, CRAZYGAMES_MCP_CONFIG_DIR: mkdtempSync(join(tmpdir(), 'cg-login-')) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    const url = await new Promise((resolve, reject) => {
      let out = '';
      child.stdout.on('data', (d) => { out += d; const m = out.match(/http:\/\/127\.0\.0\.1:\d+\//); if (m) resolve(m[0]); });
      child.on('exit', (c) => reject(new Error('exited ' + c + ': ' + out)));
    });
    const page = await (await fetch(url)).text();
    assert.match(page, /firebaseLocalStorageDb/, 'page shows the console snippet');
    assert.match(page, /allow pasting/);
    const bad = await (await fetch(url, { method: 'POST', body: new URLSearchParams({ mode: 'password', email: 'nobody@example.invalid', password: 'wrong' }) })).text();
    assert.match(bad, /INVALID_LOGIN_CREDENTIALS|login failed/);
    const badToken = await (await fetch(url, { method: 'POST', body: new URLSearchParams({ mode: 'token', token: 'not-a-token' }) })).text();
    assert.match(badToken, /refresh failed|INVALID_REFRESH_TOKEN/i);
    assert.equal(child.exitCode, null, 'keeps running after a failed attempt');
  } finally {
    child.kill();
  }
});
