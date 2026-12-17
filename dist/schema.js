import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GRAPHQL_URL } from './config.js';
const QUERY = `query{__schema{types{kind name description
 fields(includeDeprecated:true){name description args{name type{...T} defaultValue} type{...T}}
 inputFields{name description type{...T} defaultValue}
 enumValues(includeDeprecated:true){name description}
 possibleTypes{name}}}}
fragment T on __Type{kind name ofType{kind name ofType{kind name ofType{kind name ofType{kind name}}}}}`;
let cache = null;
function load() {
    cache ??= (async () => {
        let types;
        try {
            const res = await fetch(GRAPHQL_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: QUERY }) });
            types = (await res.json())?.data?.__schema?.types;
        }
        catch {
            /* offline: use snapshot */
        }
        if (!types) {
            const here = dirname(fileURLToPath(import.meta.url));
            const snap = JSON.parse(await readFile(join(here, '..', 'schema', 'introspection.json'), 'utf8'));
            types = snap.data.__schema.types;
        }
        return new Map(types.map((t) => [t.name, t]));
    })();
    return cache;
}
function ref(t) {
    if (t.kind === 'NON_NULL')
        return ref(t.ofType) + '!';
    if (t.kind === 'LIST')
        return `[${ref(t.ofType)}]`;
    return t.name;
}
function fieldLine(f) {
    const args = f.args?.length ? `(${f.args.map((a) => `${a.name}: ${ref(a.type)}${a.defaultValue ? ` = ${a.defaultValue}` : ''}`).join(', ')})` : '';
    return `  ${f.name}${args}: ${ref(f.type)}${f.description ? `  # ${f.description.replace(/\s+/g, ' ')}` : ''}`;
}
export async function describeType(name) {
    const types = await load();
    const t = types.get(name) ?? [...types.values()].find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!t)
        return `No type named ${name}. Try search.`;
    const head = `${t.kind.toLowerCase().replace('_object', '').replace('input', 'input')} ${t.name}${t.description ? `  # ${t.description}` : ''}`;
    if (t.enumValues)
        return `${head}\n${t.enumValues.map((v) => `  ${v.name}`).join('\n')}`;
    if (t.inputFields)
        return `${head} {\n${t.inputFields.map(fieldLine).join('\n')}\n}`;
    if (t.fields) {
        const fields = t.name === 'Query' || t.name === 'Mutation' ? t.fields.filter((f) => !/^(admin|copywriter|externalReviewer)/.test(f.name)) : t.fields;
        return `${head} {\n${fields.map(fieldLine).join('\n')}\n}`;
    }
    if (t.possibleTypes)
        return `${head} = ${t.possibleTypes.map((p) => p.name).join(' | ')}`;
    return head;
}
export async function searchSchema(term) {
    const types = await load();
    const q = term.toLowerCase();
    const pick = (root) => (types.get(root)?.fields ?? []).filter((f) => f.name.toLowerCase().includes(q)).map((f) => fieldLine(f).trim());
    return {
        queries: pick('Query'),
        mutations: pick('Mutation'),
        types: [...types.values()].filter((t) => !t.name.startsWith('__') && t.name.toLowerCase().includes(q)).map((t) => `${t.kind} ${t.name}`),
    };
}
