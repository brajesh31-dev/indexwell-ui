import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const port=Number(process.env.INDEXWELL_FINDING_PORT??4418);
const base=process.env.INDEXWELL_URL??`http://127.0.0.1:${port}/`;
const host=process.env.INDEXWELL_URL?null:spawn(process.execPath,['scripts/serve.mjs','dist'],{stdio:'ignore',env:{...process.env,PORT:String(port)}});
let browser;
const errors=[];
async function open(options){
  const page=await (await browser.newContext(options)).newPage();
  page.on('pageerror',e=>errors.push(e.message));
  assert((await page.goto(base))?.ok());
  if(options.permissions?.includes('clipboard-read')){
    await page.getByRole('button',{name:'Copy finding-aid install command',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#copy-finding-aid-search-status')?.textContent==='Install command copied.');
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'npm install @brajesh31-dev/finding-aid-search@1.0.0');
  }
  await page.getByRole('link',{name:/Try searching the catalog/}).click();
  await page.evaluate(()=>customElements.whenDefined('iw-finding-aid-search'));
  const search=page.locator('iw-finding-aid-search');
  await search.evaluate(e=>{
    window.findingEvidence=[];
    document.addEventListener('findingaidselect',ev=>window.findingEvidence.push({...ev.detail,frozen:Object.isFrozen(ev.detail)&&Object.isFrozen(ev.detail.record)}));
  });
  return {page,search,field:search.getByRole('searchbox',{name:'Search the finding aid',exact:true}),
    facet:search.getByRole('combobox',{name:'Archive type',exact:true}),
    region:search.getByRole('region',{name:'Finding aid results',exact:true}),
    value:()=>search.evaluate(e=>e.value),events:()=>page.evaluate(()=>window.findingEvidence),
  };
}
try{
  for(let i=0;;i++){try{if((await fetch(base)).ok)break;}catch(e){if(i===49)throw e;}if(i===49)throw Error('No preview server');await new Promise(r=>setTimeout(r,70));}
  browser=await chromium.launch({executablePath:process.env.INDEXWELL_CHROMIUM||undefined,args:['--no-sandbox']});
  const d=await open({viewport:{width:1360,height:1000},permissions:['clipboard-read','clipboard-write']});
  assert.equal((await d.value()).records.length,5);
  const titles=async x=>(await x.value()).results.map(record=>record.title);
  await d.field.fill('harbor charts');
  assert.equal((await titles(d))[0],'Harbor Charts');
  await d.field.press('Enter');
  assert.equal((await d.events()).length,0);
  await d.field.fill('harbor');
  assert((await titles(d)).includes('Harbor Charts'));
  assert((await titles(d)).includes('Harbor Light Surveys'));
  await d.facet.selectOption('manuscript');
  assert((await titles(d)).includes('Harbor Light Surveys'));
  assert((await d.value()).results.every(record=>record.type==='manuscript'));
  assert.equal((await d.events()).length,0);
  const startUrl=d.page.url();
  await d.region.getByRole('button',{name:'Harbor Light Surveys',exact:true}).press('Enter');
  const selectEvidence=await d.events();
  assert.equal(selectEvidence.length,1);
  assert.equal(selectEvidence[0].record.title,'Harbor Light Surveys');
  assert.equal(selectEvidence[0].id,selectEvidence[0].record.id);
  assert.equal(selectEvidence[0].frozen,true);
  assert.equal(d.page.url(),startUrl);

  await d.facet.selectOption('register');
  await d.field.fill('CAFE');
  assert.deepEqual(await titles(d),['Café Ledger']);
  assert.equal((await d.events()).length,1);
  await d.field.fill('unfindable-catalog-record');
  assert.deepEqual(await titles(d),[]);
  assert.equal(await d.region.getByRole('button').count(),0);
  assert.match(await d.region.innerText(),/no|match|try/i);
  await d.search.evaluate(e=>{e.records=[{id:'literal',title:'<i>Literal title</i>',type:'Register'}];e.query='literal';e.facet='';});
  assert(await d.region.getByRole('button',{name:'<i>Literal title</i>',exact:true}).isVisible());
  assert.equal(await d.region.locator('i').count(),0);
  assert.equal((await d.events()).length,1);

  const m=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await m.field.fill('cafE');
  const picked=m.region.getByRole('button',{name:'Café Ledger',exact:true});
  await picked.scrollIntoViewIfNeeded();
  const r=await picked.boundingBox();assert(r);
  await m.page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
  assert.equal((await m.events()).length,1);
  assert.equal((await m.events())[0].record.title,'Café Ledger');
  assert.equal(await m.page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
  console.log('Finding Aid Search: ranking, accent matching, facets, empty state, explicit keyboard/touch activation and 390px layout verified.');
}finally{await browser?.close();host?.kill();}
