import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const dir = resolve('dist');
const revision = process.env.GITHUB_SHA ?? 'local';
if (!/^(?:local|[a-f0-9]{40})$/.test(revision)) throw new Error('Invalid build revision');
await rm(dir, {recursive:true,force:true});
await mkdir(dir, {recursive:true});
const entries = ['index.html','study.css','art','components','docs','examples','sitemap.xml','robots.txt','README.md','LICENSE','SECURITY.md','SUPPORT.md','MAINTAINERS.md','CONTRIBUTING.md','CODE_OF_CONDUCT.md','CHANGELOG.md','TEMPLATE.md'];
for (const path of entries) {
  await cp(path, resolve(dir, path), { recursive:true, filter: file => !/(?:^|\/)test(?:\/|$)|\.test\.js$|\.d\.ts$/.test(file) });
}
await writeFile(resolve(dir,'revision.txt'),revision+'\n');
await writeFile(resolve(dir,'.nojekyll'),'');
