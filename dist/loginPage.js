import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { REFRESH_TOKEN_SNIPPET } from './auth.js';
import { PORTAL_URL } from './config.js';
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function page(message = '', ok = false) {
    return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>crazygames-mcp login</title>
<style>
body{font-family:system-ui,sans-serif;background:#0c0d14;color:#f9faff;margin:0;padding:40px 16px;display:flex;justify-content:center}
main{max-width:560px;width:100%}h1{font-size:22px}h2{font-size:16px;margin:28px 0 8px}
form{background:#1a1b28;border-radius:12px;padding:18px;margin-bottom:16px}
input,textarea,button{width:100%;box-sizing:border-box;padding:10px;margin:6px 0;border-radius:8px;border:1px solid #33354a;background:#0c0d14;color:#f9faff;font:inherit}
button{background:#6842ff;border:0;font-weight:700;cursor:pointer}small,li{color:#aaadbe}
pre{white-space:pre-wrap;word-break:break-all;background:#0c0d14;border:1px solid #33354a;border-radius:8px;padding:10px;font-size:11px;max-height:120px;overflow:auto}
.msg{padding:10px 12px;border-radius:8px;background:${ok ? '#1f5f3a' : '#5f1f2a'}}
</style><main>
<h1>Log in to the CrazyGames Developer Portal</h1>
<small>This page runs only on your computer (127.0.0.1). Your password goes to CrazyGames' login service (Firebase) and is never saved; only a refresh token is stored, readable only by you.</small>
${message ? `<p class="msg">${esc(message)}</p>` : ''}
<h2>Email and password</h2>
<form method="post"><input type="hidden" name="mode" value="password">
<input name="email" type="email" placeholder="Email" required autocomplete="username">
<input name="password" type="password" placeholder="Password" required autocomplete="current-password">
<button>Log in</button></form>
<h2>Signed up with Google?</h2>
<form method="post"><input type="hidden" name="mode" value="token">
<ol>
<li>Open <a style="color:#9c8cff" href="${PORTAL_URL}" target="_blank" rel="noreferrer">developer.crazygames.com</a> and make sure you are logged in.</li>
<li>Open DevTools (F12, or Cmd+Opt+I on a Mac) and the <b>Console</b> tab. Chrome may ask you to type <code>allow pasting</code> first.</li>
<li>Paste this and press Enter. A dialog shows your refresh token: copy it.</li>
</ol>
<pre>${esc(REFRESH_TOKEN_SNIPPET)}</pre>
<textarea name="token" rows="3" placeholder="Paste the refresh token here" required></textarea>
<button>Log in with token</button></form>
</main>`;
}
/**
 * Serves a login page on 127.0.0.1 and resolves once a login succeeds. Works without a terminal (for example
 * from an agent's shell or Claude Code's "!" prefix), which the old readline prompt did not.
 */
export async function runLoginPage(auth, opts = {}) {
    const log = opts.log ?? ((s) => console.log(s));
    return new Promise((resolve, reject) => {
        const server = createServer(async (req, res) => {
            const send = (html) => {
                res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
                res.end(html);
            };
            if (req.method !== 'POST')
                return send(page());
            let raw = '';
            for await (const chunk of req)
                raw += chunk;
            const form = new URLSearchParams(raw);
            try {
                const s = form.get('mode') === 'token'
                    ? await auth.loginWithRefreshToken(form.get('token') ?? '')
                    : await auth.loginWithPassword((form.get('email') ?? '').trim(), form.get('password') ?? '');
                send(page(`Logged in as ${s.email ?? s.uid}. You can close this tab.`, true));
                log(`Logged in as ${s.email ?? s.uid}.`);
                setTimeout(() => server.close(() => resolve({ email: s.email, uid: s.uid })), 300);
            }
            catch (e) {
                send(page(e.message));
            }
        });
        server.on('error', reject);
        server.listen(opts.port ?? 0, '127.0.0.1', () => {
            const url = `http://127.0.0.1:${server.address().port}/`;
            log(`Open this page to log in: ${url}\n(waiting for the login; Ctrl+C to cancel)`);
            if (opts.openBrowser !== false)
                openUrl(url);
        });
    });
}
function openUrl(url) {
    const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
    const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
    try {
        const child = spawn(cmd, args, { stdio: 'ignore', detached: true });
        child.on('error', () => { });
        child.unref();
    }
    catch {
        /* no browser launcher: the URL is printed */
    }
}
