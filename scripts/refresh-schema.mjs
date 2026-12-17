// Re-downloads the CrazyGames GraphQL schema (introspection is public) and the GraphQL documents
// used by the current Developer Portal build, so `npm run build` can regenerate and re-validate.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getIntrospectionQuery } from 'graphql';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const GRAPH = 'https://graph.crazygames.com';
const BUILDS = 'https://builds.crazygames.com/devportal';

async function main() {
  const res = await fetch(`${GRAPH}/graphql`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query: getIntrospectionQuery({ descriptions: true, inputValueDeprecation: true }) }),
  });
  const json = await res.json();
  if (!json.data) throw new Error('introspection failed: ' + JSON.stringify(json).slice(0, 500));
  mkdirSync(join(root, 'schema'), { recursive: true });
  writeFileSync(join(root, 'schema/introspection.json'), JSON.stringify(json));
  console.log('schema/introspection.json updated');

  const { version } = await (await fetch(`${GRAPH}/devportal-version`)).json();
  const base = `${BUILDS}/v${version}/`;
  const files = new Map();
  const queue = ['bundle.js'];
  while (queue.length) {
    const f = queue.shift();
    if (files.has(f)) continue;
    const r = await fetch(base + f);
    if (!r.ok) { files.set(f, ''); continue; }
    const text = await r.text();
    files.set(f, text);
    for (const m of text.matchAll(/["`]\.\/(?:static\/js\/)?([A-Za-z0-9_-]+\.js)["`]/g)) {
      const next = f === 'bundle.js' ? `static/js/${m[1]}` : `static/js/${m[1]}`;
      if (!files.has(next)) queue.push(next);
    }
  }
  const src = [...files.values()].join('\n');
  const out = { fragment: {}, query: {}, mutation: {} };
  const re = /(?<![A-Za-z0-9_])(query|mutation|fragment)\s+([A-Za-z0-9_]+)\s*(\(|on\s+[A-Za-z0-9_]+\s*\{|\{)/g;
  for (const m of src.matchAll(re)) {
    const [, kind, name] = m;
    if (['is', 'or', 'to', 'operation', 'operations', 'on'].includes(name)) continue;
    let i = src.indexOf('{', m.index);
    let depth = 0;
    let j = i;
    for (; j < src.length; j++) {
      const c = src[j];
      if (c === '{') depth++;
      else if (c === '}' && --depth === 0) break;
      else if (c === '`') break;
    }
    const body = src.slice(m.index, j + 1).replace(/\$\{[^}]*\}/g, '');
    out[kind][name] ??= body;
  }
  // Keep developer-facing documents only; staff tools (admin, copywriter, reviewer, ads ops) are not used here.
  const staff = /^(admin|copywriter|externalreviewer|getads|updateads|addads|getmainapp|updatemain|getpublishing|updatepublishing|getusers|addcopy|deletecopy|updatecopy|approvedev|unapprovedev|deletedev|migratedev|setdeveloper|getdevelopergrp|createdevelopergrp|updatedevelopergrp|deletedevelopergrp|getadgroups|updateadgroups|getinvitation|createinvited|adddevelopergame|requestrevenue|getgamerevenue|updateagreements|filteredsub|submissionassign|submissionshort|updatesubmission|businesssub|commercialgame|marketinggame|manuallyfeatured|alldevelopers|getdeveloper$|getdevelopergames|gethomepage|addtag|archivetag|deletetag|gettagnames|faqmachine|gamedescriptionmachine|gameleaderboardguidemachine|tagdescriptionmachine|activegamerelease|getgames|searchgames|getlatesttipalti|getalgameartwork)/i;
  for (const kind of ['query', 'mutation']) for (const name of Object.keys(out[kind])) if (staff.test(name)) delete out[kind][name];
  for (const name of Object.keys(out.fragment)) if (/^(Admin|ExternalReviewer|MainAppAdsTxt|ReleasePipeline|GameRelease|GameLifecycle|AnalyticsExperiment|SurveyQuestion|GameAlert|GameListItem)/.test(name)) delete out.fragment[name];
  writeFileSync(join(root, 'schema/portal-documents.json'), JSON.stringify(out, null, 1));
  console.log(`schema/portal-documents.json updated from devportal v${version} (${files.size} files)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
