import { readdir, readFile, stat } from 'node:fs/promises';
import { basename, dirname, extname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// This checker covers ordinary repository-relative links in authored guides.
// External HTTP links and GitHub-specific rendering are separate checks.
const root=fileURLToPath(new URL('../',import.meta.url));
const rootDocs=(await readdir(root)).filter(f=>f.endsWith('.md'));
const guideDocs=(await readdir(resolve(root,'docs'))).filter(f=>f.endsWith('.md')).map(f=>'docs/'+f);
const componentDocs=(await readdir(resolve(root,'components'),{withFileTypes:true}))
  .filter(f=>f.isDirectory()&&!f.name.startsWith('.'))
  .map(f=>'components/'+f.name+'/README.md');
const sources=[...rootDocs,...guideDocs,...componentDocs,'.github/pull_request_template.md'];
const errors=[];
let traversed=0;
const read=async path=>readFile(path,'utf8');
const stripCode=s=>s.replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm,'');
const anchorCache=new Map();
async function anchors(path){
  if(anchorCache.has(path))return anchorCache.get(path);
  const set=new Set();
  for(const h of stripCode(await read(path)).matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)){
    const base=h[1].toLowerCase().replace(/[^\p{L}\p{N}_\- ]/gu,'').trim().replace(/ /g,'-');
    let id=base,i=1;
    while(set.has(id))id=base+'-'+i++;
    set.add(id);
  }
  anchorCache.set(path,set);
  return set;
}
for(const name of sources){
  const source=resolve(root,name), data=stripCode(await read(source));
  const inline=[...data.matchAll(/!?\[[^\n\]]*\]\(<?([^\s)>]+)>?(?:\s+"[^"\n]*")?\)/g)].map(m=>m[1]);
  const html=[...data.matchAll(/<img\s+[^>]*?\bsrc="([^"]+)"/gi)].map(m=>m[1]);
  for(const link of new Set([...inline,...html])){
    if(/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(link))continue;
    traversed++;
    const [loc,hash]=link.split('#',2);
    let path,fragment;
    try{path=loc?resolve(dirname(source),decodeURIComponent(loc.split('?')[0])):source;fragment=hash?decodeURIComponent(hash):'';}
    catch{errors.push(name+': invalid link encoding '+link);continue;}
    const fromRoot=relative(root,path);
    if(fromRoot.startsWith('..')||loc.startsWith('/')){errors.push(name+': link leaves repository '+link);continue;}
    try{await stat(path);}catch{errors.push(name+': missing '+link);continue;}
    if(fragment&&extname(path)==='.md'&&!(await anchors(path)).has(fragment))errors.push(name+': missing heading '+fragment+' in '+basename(path));
  }
}
if(errors.length)throw Error(errors.join('\n'));
console.log(`Verified ${traversed} local links across ${sources.length} Markdown files.`);
