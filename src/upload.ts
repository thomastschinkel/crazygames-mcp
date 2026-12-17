import { mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, relative, sep } from 'node:path';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import AdmZip from 'adm-zip';
import type { CrazyGamesClient } from './client.js';
import { PRESIGN_CHECK_URL, PRESIGN_URL, UPLOAD_URL } from './config.js';

/** What the submission mutations take in `gameFiles` / `uploadedFile`. */
export interface UploadedFileInput {
  path: string;
  size: number;
  uploadId: string;
}

const IGNORED = new Set(['.DS_Store', 'Thumbs.db', '__MACOSX', '.git']);
const CONCURRENCY = 6;

/**
 * Uploads a game build the way the portal does: ask for presigned URLs, PUT each file to storage,
 * then confirm each upload. Accepts a build folder or a .zip of one. Paths are kept relative to the
 * build root (the folder that holds index.html, when a zip wraps it in a single top folder).
 */
export async function uploadBuild(
  client: CrazyGamesClient,
  buildPath: string,
  onProgress?: (done: number, total: number) => void,
): Promise<{ files: UploadedFileInput[]; totalBytes: number; root: string }> {
  let root = buildPath;
  let tempDir: string | null = null;
  if ((await stat(buildPath)).isFile()) {
    if (!buildPath.toLowerCase().endsWith('.zip')) throw new Error('buildPath must be a folder or a .zip file');
    tempDir = await mkdtemp(join(tmpdir(), 'cg-build-'));
    new AdmZip(buildPath).extractAllTo(tempDir, true);
    root = tempDir;
  }
  try {
    root = await findBuildRoot(root);
    const paths = await listFiles(root);
    if (paths.length === 0) throw new Error(`No files found in ${buildPath}`);
    const rel = paths.map((p) => relative(root, p).split(sep).join('/'));

    const presignRes = await client.authorizedFetch(PRESIGN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(rel.map((path) => ({ path, name: basename(path) }))),
    });
    if (!presignRes.ok) throw new Error(`request-presigned-url failed (${presignRes.status}): ${await presignRes.text()}`);
    const presigned = (await presignRes.json()) as Array<{ presignedUrl: string; encoding?: string; type?: string }>;
    if (!Array.isArray(presigned) || presigned.length !== rel.length) {
      throw new Error(`Unexpected presign response: ${JSON.stringify(presigned).slice(0, 300)}`);
    }

    const results: UploadedFileInput[] = new Array(rel.length);
    let done = 0;
    let next = 0;
    const worker = async () => {
      while (next < rel.length) {
        const i = next++;
        results[i] = await uploadOne(client, paths[i], rel[i], presigned[i]);
        onProgress?.(++done, rel.length);
      }
    };
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, rel.length) }, worker));
    return { files: results, totalBytes: results.reduce((n, f) => n + f.size, 0), root };
  } finally {
    if (tempDir) await rm(tempDir, { recursive: true, force: true });
  }
}

async function uploadOne(
  client: CrazyGamesClient,
  absPath: string,
  relPath: string,
  presigned: { presignedUrl: string; encoding?: string; type?: string },
): Promise<UploadedFileInput> {
  const body = await readFile(absPath);
  const headers: Record<string, string> = { 'If-None-Match': '*' };
  if (presigned.type) headers['Content-Type'] = presigned.type;
  if (presigned.encoding) headers['Content-Encoding'] = presigned.encoding;
  const put = await fetch(presigned.presignedUrl, { method: 'PUT', body, headers });
  if (!put.ok) throw new Error(`Upload of ${relPath} failed (${put.status}): ${(await put.text()).slice(0, 300)}`);

  const check = await client.authorizedFetch(PRESIGN_CHECK_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ filePath: relPath, uncompressedSize: uncompressedSize(body, presigned.encoding), presignedUrl: presigned.presignedUrl }),
  });
  if (!check.ok) throw new Error(`Upload check of ${relPath} failed (${check.status}): ${(await check.text()).slice(0, 300)}`);
  const json = (await check.json()) as { fileName: string; size: number; uploadId: string };
  return { path: json.fileName, size: json.size, uploadId: json.uploadId };
}

/** Same rule as the portal: decompressed size for gzip/brotli files, otherwise the byte size. */
function uncompressedSize(buf: Buffer, encoding?: string): number {
  const kind = encoding || (buf[0] === 0x1f && buf[1] === 0x8b ? 'gzip' : buf[0] === 0xce && buf[1] === 0xb2 ? 'br' : 'unknown');
  try {
    if (kind === 'gzip') return gunzipSync(buf).length;
    if (kind === 'br') return brotliDecompressSync(buf).length;
  } catch {
    /* not actually compressed */
  }
  return buf.length;
}

async function findBuildRoot(dir: string): Promise<string> {
  const entries = (await readdir(dir, { withFileTypes: true })).filter((e) => !IGNORED.has(e.name));
  if (entries.some((e) => e.isFile() && e.name.toLowerCase() === 'index.html')) return dir;
  const dirs = entries.filter((e) => e.isDirectory());
  if (dirs.length === 1 && entries.length === 1) return findBuildRoot(join(dir, dirs[0].name));
  return dir;
}

async function listFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (IGNORED.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await listFiles(p)));
    else if (e.isFile()) out.push(p);
  }
  return out.sort();
}

const MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
};

/** Uploads a single file (cover image or video) through the portal's multipart /upload endpoint. */
export async function uploadSingleFile(client: CrazyGamesClient, filePath: string): Promise<UploadedFileInput & Record<string, unknown>> {
  const buf = await readFile(filePath);
  const name = basename(filePath);
  const type = MIME[name.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream';
  const form = new FormData();
  form.append('file', new Blob([buf], { type }), name);
  const url = new URL(UPLOAD_URL);
  url.searchParams.set('fileName', name);
  const res = await client.authorizedFetch(url.toString(), { method: 'POST', body: form });
  const text = await res.text();
  if (!res.ok) throw new Error(`Upload of ${name} failed (${res.status}): ${text.slice(0, 300)}`);
  const json = JSON.parse(text);
  const first = Array.isArray(json) ? json[0] : json;
  if (!first?.uploadId) throw new Error(`Unexpected upload response: ${text.slice(0, 300)}`);
  return { ...first, path: first.path ?? name, size: first.size ?? buf.length, uploadId: String(first.uploadId) };
}
