import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const port=Number(process.env.INDEXWELL_REFERENCE_PORT??4413);
const base=process.env.INDEXWELL_URL??`http://127.0.0.1:${port}/`;
const host=process.env.INDEXWELL_URL?null:spawn(process.execPath,['scripts/serve.mjs','dist'],{stdio:'ignore',env:{...process.env,PORT:String(port)}});
const errors=[];
let browser;
async function open(options){
  const page=await (await browser.newContext(options)).newPage();
  page.on('pageerror',e=>errors.push(e.message));
  assert((await page.goto(base))?.ok());
  if(options.permissions?.includes('clipboard-read')){
    await page.getByRole('button',{name:'Copy reference install command',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#copy-reference-ledger-status')?.textContent==='Install command copied.');
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'npm install @brajesh31-dev/reference-ledger@1.0.0');
  }
  await page.getByRole('link',{name:/Try linking records/}).click();
  await page.evaluate(()=>customElements.whenDefined('iw-reference-ledger'));
  const ledger=page.locator('iw-reference-ledger');
  await ledger.evaluate(e=>{window.relationships=[];document.addEventListener('referenceledgerchange',ev=>window.relationships.push(ev.detail));});
  return {page,ledger,value:()=>ledger.evaluate(e=>e.value),events:()=>page.evaluate(()=>window.relationships)};
}
try{
  for(let i=0;;i++){try{if((await fetch(base)).ok)break;}catch(e){if(i===49)throw e;}if(i===49)throw Error('No preview server');await new Promise(r=>setTimeout(r,70));}
  browser=await chromium.launch({executablePath:process.env.INDEXWELL_CHROMIUM||undefined,args:['--no-sandbox']});
  const {ledger,value,events}=await open({viewport:{width:1360,height:1000},permissions:['clipboard-read','clipboard-write']});
  const target=ledger.getByRole('combobox',{name:'Reference target',exact:true});
  const source=ledger.getByRole('combobox',{name:'Source record',exact:true});
  const link=ledger.getByRole('button',{name:'Link selected reference',exact:true});
  const unlink=ledger.getByRole('button',{name:'Unlink reference',exact:true});
  const undo=ledger.getByRole('button',{name:'Undo last link',exact:true});
  const current=ledger.getByRole('region',{name:'Current links',exact:true});
  assert.equal((await value()).selectedSourceId,'field-guide');
  assert.equal((await value()).links.find(x=>x.sourceId==='field-guide')?.targetId,'route-map');
  await target.selectOption('photo-credit');
  assert.equal((await value()).selectedTargetId,'photo-credit');
  assert.equal((await value()).links.find(x=>x.sourceId==='field-guide')?.targetId,'route-map');
  assert.equal((await events()).length,0);
  await ledger.locator('.bridge[data-preview]').waitFor({state:'attached'});
  await link.press('Enter');
  assert.equal((await value()).links.find(x=>x.sourceId==='field-guide')?.targetId,'photo-credit');
  assert.deepEqual((await events()).map(({action,sourceId,targetId,previousTargetId,source})=>({action,sourceId,targetId,previousTargetId,source})),[
    {action:'link',sourceId:'field-guide',targetId:'photo-credit',previousTargetId:'route-map',source:'keyboard'},
  ]);
  assert(await current.isVisible());
  await unlink.click();
  assert.equal((await value()).links.some(x=>x.sourceId==='field-guide'),false);
  assert.equal((await events()).at(-1).action,'unlink');
  await undo.press('Enter');
  assert.equal((await value()).links.find(x=>x.sourceId==='field-guide')?.targetId,'photo-credit');
  assert.equal((await events()).at(-1).action,'undo');
  const n=(await events()).length;
  await source.selectOption('archive-note');
  assert.equal((await events()).length,n);
  await ledger.evaluate(e=>{
    const old=e.value; old.sources[0].title='Leaked';
    e.sources=[{id:'test',title:'<b>Literal</b>'}];
    e.targets=[{id:'proof',title:'Proof'}];e.links=[{sourceId:'test',targetId:'proof'}];
  });
  assert.equal((await value()).sources[0].title,'<b>Literal</b>');
  assert.equal(await current.locator('b').count(),0);
  assert.equal((await events()).length,n);

  const mobile=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await mobile.ledger.getByRole('combobox',{name:'Reference target',exact:true}).selectOption('photo-credit');
  const action=mobile.ledger.getByRole('button',{name:'Link selected reference',exact:true});await action.scrollIntoViewIfNeeded();
  const rect=await action.boundingBox();await mobile.page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
  assert.equal((await mobile.value()).links.find(x=>x.sourceId==='field-guide')?.targetId,'photo-credit');
  assert.equal((await mobile.events()).length,1);
  assert.equal(await mobile.page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
  console.log('Reference Ledger: preview isolation, keyboard commit, unlink/undo, safe text and 390px touch verified.');
}finally{await browser?.close();host?.kill();}
