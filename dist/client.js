import { GRAPHQL_URL } from './config.js';
import { OPERATIONS } from './generated/operations.js';
export class GraphQLRequestError extends Error {
    errors;
    data;
    constructor(message, errors, data) {
        super(message);
        this.errors = errors;
        this.data = data;
    }
}
/**
 * One line per distinct message: the API often repeats "An error occurred." for every field it refuses,
 * so identical messages are counted and the fields they hit (path without list indexes) listed once.
 */
export function summarizeErrors(errors) {
    const groups = new Map();
    for (const e of errors) {
        const code = e.extensions?.code;
        const key = `${e.message}${code ? ` [${code}]` : ''}`;
        const g = groups.get(key) ?? { count: 0, fields: new Set() };
        g.count++;
        if (Array.isArray(e.path))
            g.fields.add(e.path.filter((p) => typeof p === 'string').join('.'));
        groups.set(key, g);
    }
    return [...groups]
        .map(([key, g]) => {
        const fields = [...g.fields].filter(Boolean);
        const shown = fields.slice(0, 5).join(', ') + (fields.length > 5 ? `, +${fields.length - 5} more` : '');
        return `${key}${g.count > 1 ? ` (x${g.count})` : ''}${fields.length ? ` at ${shown}` : ''}`;
    })
        .join('; ');
}
/** Field paths the API refused, e.g. ["game.revenueShareAgreements"]. */
export function erroredFields(err) {
    const out = new Set();
    for (const e of err.errors)
        if (Array.isArray(e.path))
            out.add(e.path.filter((p) => typeof p === 'string').join('.'));
    return [...out];
}
export class CrazyGamesClient {
    auth;
    constructor(auth) {
        this.auth = auth;
    }
    /** Runs one of the validated portal operations. */
    async op(key, variables = {}) {
        const op = OPERATIONS[key];
        return this.graphql(op.document, variables, op.name);
    }
    /** Runs any GraphQL document against the portal API as the logged-in developer. */
    async graphql(query, variables = {}, operationName, authenticated = true) {
        const headers = { 'content-type': 'application/json', accept: 'application/json' };
        if (authenticated)
            headers.authorization = `Bearer ${await this.auth.idToken()}`;
        const res = await fetch(GRAPHQL_URL, {
            method: 'POST',
            headers,
            body: JSON.stringify({ query, variables, operationName }),
        });
        const text = await res.text();
        let json;
        try {
            json = JSON.parse(text);
        }
        catch {
            throw new Error(`CrazyGames API returned HTTP ${res.status}: ${text.slice(0, 500)}`);
        }
        if (json.errors?.length) {
            const msg = summarizeErrors(json.errors);
            throw new GraphQLRequestError(`CrazyGames API error: ${msg}` +
                (msg.includes('An error occurred') ? ' (the API hides details; usually a permission problem, a wrong id, or a value it rejects)' : ''), json.errors, json.data);
        }
        if (!res.ok)
            throw new Error(`CrazyGames API returned HTTP ${res.status}`);
        return json.data;
    }
    async authorizedFetch(url, init = {}) {
        const headers = new Headers(init.headers);
        headers.set('authorization', `Bearer ${await this.auth.idToken()}`);
        return fetch(url, { ...init, headers });
    }
}
