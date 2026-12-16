import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';

const port=Number(process.env.INDEXWELL_LABEL_PORT??4412);
const base=process.env.INDEXWELL_URL??`http://127.0.0.1:${port}/`;
const host=process.env.INDEXWELL_URL?null:spawn(process.execPath,['scripts/serve.mjs','dist'],{stdio:'ignore',env:{...process.env,PORT:String(port)}});
const errors=[];
let browser;

async function open(options){
  const page=await (await browser.newContext(options)).newPage();
  page.on('pageerror',e=>errors.push(e.message));
  assert((await page.goto(base))?.ok());
  if(options.permissions?.includes('clipboard-read')){
    await page.getByRole('button',{name:'Copy label install command',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#copy-label-press-status')?.textContent==='Install command copied.');
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'npm install @brajesh31-dev/label-press@1.0.0');
  }
  await page.getByRole('link',{name:/Try the label press/}).click();
  await page.evaluate(()=>customElements.whenDefined('iw-label-press'));
  const press=page.locator('iw-label-press');
  await press.evaluate(e=>{
    window.labels=[];
    document.addEventListener('labelpresschange',event=>window.labels.push(event.detail));
  });
  return {page,press,value:()=>press.evaluate(e=>e.value),events:()=>page.evaluate(()=>window.labels)};
}
try{
  for(let i=0;;i++){try{if((await fetch(base)).ok)break;}catch(e){if(i===49)throw e;}if(i===49)throw Error('No preview server');await new Promise(r=>setTimeout(r,70));}
  browser=await chromium.launch({executablePath:process.env.INDEXWELL_CHROMIUM||undefined,args:['--no-sandbox']});
  const {press,value,events}=await open({viewport:{width:1360,height:1000},permissions:['clipboard-read','clipboard-write']});
  const stamp=press.getByRole('button',{name:'Source verified',exact:true});
  const undo=press.getByRole('button',{name:'Undo last action',exact:true});
  const current=press.getByRole('region',{name:'Current labels',exact:true});
  assert.equal((await value()).record.id,'field-guide');
  assert.deepEqual((await value()).activeLabelIds,['layout']);
  await stamp.press('Enter');
  assert.equal(await stamp.getAttribute('aria-pressed'),'true');
  assert.deepEqual((await value()).activeLabelIds,['layout','source']);
  assert.match(await current.textContent(),/Source verified/);
  assert.deepEqual((await events()).map(({action,id,source})=>({action,id,source})),[{action:'apply',id:'source',source:'keyboard'}]);
  await stamp.press('Space');
  assert.equal(await stamp.getAttribute('aria-pressed'),'false');
  assert.equal((await events()).at(-1).action,'remove');
  await undo.press('Enter');
  assert.equal(await stamp.getAttribute('aria-pressed'),'true');
  assert.equal((await events()).at(-1).action,'undo');

  const n=(await events()).length;
  await press.evaluate(e=>{
    const snapshot=e.value; snapshot.activeLabelIds.push('ready');
    e.record={id:'new-proof',title:'<em>Literal proof</em>',subtitle:'Second record'};
  });
  assert.equal((await value()).record.title,'<em>Literal proof</em>');
  assert.equal(await press.locator('em').count(),0);
  assert.deepEqual((await value()).activeLabelIds,[]);
  assert.equal((await value()).canUndo,false);
  assert.equal((await events()).length,n);

  const mobile=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const tile=mobile.press.getByRole('button',{name:'Copy pass',exact:true});await tile.scrollIntoViewIfNeeded();
  const rect=await tile.boundingBox();
  await mobile.page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
  assert.equal(await tile.getAttribute('aria-pressed'),'true');
  assert((await mobile.value()).activeLabelIds.includes('copy'));
  assert.equal((await mobile.events()).at(-1).action,'apply');
  assert.equal(await mobile.page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
  console.log('Label Press: keyboard apply/remove, undo, record isolation, safe text and 390px touch passed.');
}finally{await browser?.close();host?.kill();}
