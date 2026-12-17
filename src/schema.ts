import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GRAPHQL_URL } from './config.js';

/** Minimal introspection shape (no graphql-js dependency at runtime). */
interface TypeRef { kind: string; name: string | null; ofType?: TypeRef | null }
interface Field { name: string; description?: string | null; args?: Array<{ name: string; type: TypeRef; defaultValue?: string | null }>; type: TypeRef }
interface FullType {
  kind: string;
  name: string;
  description?: string | null;
  fields?: Field[] | null;
  inputFields?: Field[] | null;
  enumValues?: Array<{ name: string; description?: string | null }> | null;
  possibleTypes?: Array<{ name: string }> | null;
}

const QUERY = `query{__schema{types{kind name description
 fields(includeDeprecated:true){name description args{name type{...T} defaultValue} type{...T}}
 inputFields{name description type{...T} defaultValue}
 enumValues(includeDeprecated:true){name description}
 possibleTypes{name}}}}
fragment T on __Type{kind name ofType{kind name ofType{kind name ofType{kind name ofType{kind name}}}}}`;

let cache: Promise<Map<string, FullType>> | null = null;

function load(): Promise<Map<string, FullType>> {
  cache ??= (async () => {
    let types: FullType[] | undefined;
    try {
      const res = await fetch(GRAPHQL_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: QUERY }) });
      types = ((await res.json()) as any)?.data?.__schema?.types;
    } catch {
      /* offline: use snapshot */
    }
    if (!types) {
      const here = dirname(fileURLToPath(import.meta.url));
      const snap = JSON.parse(await readFile(join(here, '..', 'schema', 'introspection.json'), 'utf8'));
      types = snap.data.__schema.types;
    }
    return new Map(types!.map((t) => [t.name, t]));
  })();
  return cache;
}

function ref(t: TypeRef): string {
  if (t.kind === 'NON_NULL') return ref(t.ofType!) + '!';
  if (t.kind === 'LIST') return `[${ref(t.ofType!)}]`;
  return t.name!;
}

function fieldLine(f: Field): string {
  const args = f.args?.length ? `(${f.args.map((a) => `${a.name}: ${ref(a.type)}${a.defaultValue ? ` = ${a.defaultValue}` : ''}`).join(', ')})` : '';
  return `  ${f.name}${args}: ${ref(f.type)}${f.description ? `  # ${f.description.replace(/\s+/g, ' ')}` : ''}`;
}

export async function describeType(name: string): Promise<string> {
  const types = await load();
  const t = types.get(name) ?? [...types.values()].find((x) => x.name.toLowerCase() === name.toLowerCase());
  if (!t) return `No type named ${name}. Try search.`;
  const head = `${t.kind.toLowerCase().replace('_object', '').replace('input', 'input')} ${t.name}${t.description ? `  # ${t.description}` : ''}`;
  if (t.enumValues) return `${head}\n${t.enumValues.map((v) => `  ${v.name}`).join('\n')}`;
  if (t.inputFields) return `${head} {\n${t.inputFields.map(fieldLine).join('\n')}\n}`;
  if (t.fields) {
    const fields = t.name === 'Query' || t.name === 'Mutation' ? t.fields.filter((f) => !/^(admin|copywriter|externalReviewer)/.test(f.name)) : t.fields;
    return `${head} {\n${fields.map(fieldLine).join('\n')}\n}`;
  }
  if (t.possibleTypes) return `${head} = ${t.possibleTypes.map((p) => p.name).join(' | ')}`;
  return head;
}

export async function searchSchema(term: string): Promise<Record<string, string[]>> {
  const types = await load();
  const q = term.toLowerCase();
  const pick = (root: string) =>
    (types.get(root)?.fields ?? []).filter((f) => f.name.toLowerCase().includes(q)).map((f) => fieldLine(f).trim());
  return {
    queries: pick('Query'),
    mutations: pick('Mutation'),
    types: [...types.values()].filter((t) => !t.name.startsWith('__') && t.name.toLowerCase().includes(q)).map((t) => `${t.kind} ${t.name}`),
  };
}
