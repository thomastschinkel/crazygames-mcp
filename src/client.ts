import { Auth } from './auth.js';
import { GRAPHQL_URL } from './config.js';
import { OPERATIONS, type OperationKey } from './generated/operations.js';

export class GraphQLRequestError extends Error {
  constructor(
    message: string,
    readonly errors: unknown[],
    readonly data: unknown,
  ) {
    super(message);
  }
}

export class CrazyGamesClient {
  constructor(readonly auth: Auth) {}

  /** Runs one of the validated portal operations. */
  async op<T = any>(key: OperationKey, variables: Record<string, unknown> = {}): Promise<T> {
    const op = OPERATIONS[key];
    return this.graphql<T>(op.document, variables, op.name);
  }

  /** Runs any GraphQL document against the portal API as the logged-in developer. */
  async graphql<T = any>(query: string, variables: Record<string, unknown> = {}, operationName?: string, authenticated = true): Promise<T> {
    const headers: Record<string, string> = { 'content-type': 'application/json', accept: 'application/json' };
    if (authenticated) headers.authorization = `Bearer ${await this.auth.idToken()}`;
    const res = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, variables, operationName }),
    });
    const text = await res.text();
    let json: { data?: T; errors?: Array<{ message: string; path?: unknown; extensions?: unknown }> };
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(`CrazyGames API returned HTTP ${res.status}: ${text.slice(0, 500)}`);
    }
    if (json.errors?.length) {
      const msg = json.errors
        .map((e) => {
          const code = (e.extensions as any)?.code;
          return `${e.message}${code ? ` [${code}]` : ''}${e.path ? ` at ${JSON.stringify(e.path)}` : ''}`;
        })
        .join('; ');
      throw new GraphQLRequestError(
        `CrazyGames API error: ${msg}` +
          (msg.includes('An error occurred') ? ' (the API hides details; usually a permission problem, a wrong id, or a value it rejects)' : ''),
        json.errors,
        json.data,
      );
    }
    if (!res.ok) throw new Error(`CrazyGames API returned HTTP ${res.status}`);
    return json.data as T;
  }

  async authorizedFetch(url: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    headers.set('authorization', `Bearer ${await this.auth.idToken()}`);
    return fetch(url, { ...init, headers });
  }
}
