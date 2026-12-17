#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { Auth } from './auth.js';
import { CrazyGamesClient } from './client.js';
import { registerTools } from './tools.js';
import { VERSION } from './version.js';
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
/** `crazygames-mcp login`: opens a local login page (works with or without a terminal). */
async function cliLogin(client) {
    const { runLoginPage } = await import('./loginPage.js');
    const portArg = process.argv.find((a) => a.startsWith('--port='));
    await runLoginPage(client.auth, {
        port: portArg ? Number(portArg.split('=')[1]) : undefined,
        openBrowser: !process.argv.includes('--no-browser'),
    });
}
main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
});
