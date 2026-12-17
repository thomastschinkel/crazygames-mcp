import { readFileSync } from 'node:fs';
/** The version this process runs. Keep in step with package.json (a test checks it). */
export const VERSION = '0.1.3';
const STARTED_AT = new Date().toISOString();
/**
 * Which version runs and which is installed on disk. MCP clients keep the server process alive across
 * rebuilds, so after an update the agent can still be talking to the old code until it reconnects.
 */
export function serverInfo() {
    let installed = null;
    try {
        installed = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version ?? null;
    }
    catch {
        /* not next to a package.json (bundled elsewhere) */
    }
    const restartNeeded = installed !== null && installed !== VERSION;
    return {
        version: VERSION,
        startedAt: STARTED_AT,
        ...(installed ? { installedVersion: installed } : {}),
        ...(restartNeeded ? { restartNeeded: `Version ${installed} is installed but ${VERSION} is running: reconnect the MCP server (Claude Code: /mcp, then reconnect crazygames) to use it.` } : {}),
    };
}
