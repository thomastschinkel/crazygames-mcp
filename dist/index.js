#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { Auth } from './auth.js';
import { CrazyGamesClient } from './client.js';
import { registerTools } from './tools.js';
const VERSION = '0.1.0';
async function main() {
    const args = process.argv.slice(2);
    if (args.includes('--version') || args.includes('-v')) {
        console.log(VERSION);
        return;
    }
    const client = new CrazyGamesClient(new Auth());
    if (args[0] === 'login') {
        await cliLogin(client);
        return;
    }
    if (args[0] === 'logout') {
        await client.auth.logout();
        console.log('Logged out.');
        return;
    }
    if (args[0] === 'status') {
        console.log(JSON.stringify(await client.auth.status(), null, 2));
        return;
    }
    const server = new McpServer({ name: 'crazygames', version: VERSION }, {
        instructions: 'Tools for the CrazyGames Developer Portal (developer.crazygames.com): publish and update web games, covers and videos, ' +
            'analytics, revenue, payouts, player feedback and leaderboards. Call cg_auth_status first; call cg_guide for the publish/update workflow.',
    });
    registerTools(server, client);
    await server.connect(new StdioServerTransport());
}
/** `crazygames-mcp login`: interactive login from a terminal, saves the refresh token. */
async function cliLogin(client) {
    const { createInterface } = await import('node:readline/promises');
    const { REFRESH_TOKEN_SNIPPET } = await import('./auth.js');
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const mode = (await rl.question('Log in with (1) email + password or (2) refresh token from the browser (Google accounts)? [1/2] ')).trim();
    try {
        if (mode === '2') {
            console.log('\nOpen https://developer.crazygames.com logged in, open DevTools > Console and run:\n');
            console.log(REFRESH_TOKEN_SNIPPET + '\n');
            const token = await rl.question('Paste the refresh token: ');
            const s = await client.auth.loginWithRefreshToken(token);
            console.log(`Logged in as ${s.email ?? s.uid}.`);
        }
        else {
            const email = await rl.question('Email: ');
            const password = await askHidden('Password: ');
            const s = await client.auth.loginWithPassword(email.trim(), password);
            console.log(`Logged in as ${s.email ?? s.uid}.`);
        }
    }
    finally {
        rl.close();
    }
}
function askHidden(prompt) {
    return new Promise((resolve) => {
        process.stdout.write(prompt);
        const stdin = process.stdin;
        let value = '';
        const wasRaw = stdin.isRaw;
        if (stdin.isTTY)
            stdin.setRawMode(true);
        stdin.resume();
        const onData = (buf) => {
            for (const ch of buf.toString('utf8')) {
                if (ch === '\r' || ch === '\n') {
                    stdin.off('data', onData);
                    if (stdin.isTTY)
                        stdin.setRawMode(wasRaw);
                    process.stdout.write('\n');
                    resolve(value);
                    return;
                }
                if (ch === '\u0003')
                    process.exit(130);
                if (ch === '\u007f')
                    value = value.slice(0, -1);
                else
                    value += ch;
            }
        };
        stdin.on('data', onData);
    });
}
main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
});
