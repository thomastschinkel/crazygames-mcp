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
            const msg = json.errors
                .map((e) => {
                const code = e.extensions?.code;
                return `${e.message}${code ? ` [${code}]` : ''}${e.path ? ` at ${JSON.stringify(e.path)}` : ''}`;
            })
                .join('; ');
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
