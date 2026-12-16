import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const arg=process.argv[2];
if(!arg)throw Error('Pass the output of zipinfo -1 for the template archive');
const root=fileURLToPath(new URL('../',import.meta.url));
const names=readFileSync(arg,'utf8').split(/\r?\n/).filter(Boolean);
const prefix='indexwell-ui/';
assert.equal(new Set(names).size,names.length,'No duplicate archive paths');
for(const name of names){
 assert(name.startsWith(prefix),`Path outside template: ${name}`);
 assert(!/\\|(^|\/)\.\.(\/|$)/.test(name),`Unexpected path: ${name}`);
 assert(!/(^|\/)(?:\.git|node_modules|dist|release-site|artifacts|\.env(?:\..*)?)(?:\/|$)/.test(name),`Unwanted build or credential path: ${name}`);
 assert(!/\.(?:tgz|zip|pem|key|p12)$/i.test(name),`Unwanted nested archive or key file: ${name}`);
}
const entries=new Set(names);
const requirePath=path=>assert(entries.has(prefix+path),`Missing archive entry: ${path}`);
for(const path of ['index.html','README.md','LICENSE','TEMPLATE.md','package.json','package-lock.json','sitemap.xml','scripts/stage.mjs','docs/ARCHITECTURE.md','docs/ACCESSIBILITY.md','docs/PERFORMANCE.md','docs/BROWSER_SUPPORT.md','docs/PRIVACY.md','docs/INTEGRATION.md','examples/compose/index.html','scripts/verify-doc-links.mjs','.github/workflows/quality.yml','.github/workflows/pages.yml'])requirePath(path);
const slugs=readdirSync(resolve(root,'components'),{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name).sort();
assert(slugs.length===10,`Expected exactly ten finished component folders, got ${slugs.length}`);
const gallery=readFileSync(resolve(root,'index.html'),'utf8');
for(const slug of slugs){
  for(const filename of ['index.js','index.d.ts','demo.html','README.md','LICENSE','package.json'])requirePath(`components/${slug}/${filename}`);
  const manifest=JSON.parse(readFileSync(resolve(root,'components',slug,'package.json'),'utf8'));
  assert.equal(manifest.name,'@brajesh31-dev/'+slug,`Wrong scope for ${slug}`);
  assert(gallery.includes('npm install '+manifest.name+'@'+manifest.version),`No verified pinned install for ${slug}`);
  assert(gallery.includes(`./components/${slug}/demo.html`),`No direct gallery link for ${slug}`);
}
console.log(`Verified starter archive structure, ${slugs.length} component folders and matching gallery links.`);
