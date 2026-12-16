import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';

const port=Number(process.env.INDEXWELL_REVISION_PORT??4411);
const base=process.env.INDEXWELL_URL??`http://127.0.0.1:${port}/`;
const server=process.env.INDEXWELL_URL?null:spawn(process.execPath,['scripts/serve.mjs','dist'],{stdio:'ignore',env:{...process.env,PORT:String(port)}});
const errors=[];
let browser;

async function open(options){
  const page=await (await browser.newContext(options)).newPage();
  page.on('pageerror',e=>errors.push(e.message));
  assert((await page.goto(base))?.ok());
  if(options.permissions?.includes('clipboard-read')){
    await page.getByRole('button',{name:'Copy revision install command',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#copy-revision-spine-status')?.textContent==='Install command copied.');
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'npm install @brajesh31-dev/revision-spine@1.0.0');
  }
  await page.getByRole('link',{name:/Browse revisions/}).click();
  await page.evaluate(()=>customElements.whenDefined('iw-revision-spine'));
  const spine=page.locator('iw-revision-spine');
  await spine.evaluate(e=>{
    window.changes=[];
    document.addEventListener('revisionspinechange',ev=>window.changes.push(ev.detail));
  });
  return {page,spine,value:()=>spine.evaluate(e=>e.value),events:()=>page.evaluate(()=>window.changes)};
}

try{
  for(let i=0;;i++){try{if((await fetch(base)).ok)break;}catch(e){if(i===49)throw e;}if(i===49)throw Error('No preview server');await new Promise(r=>setTimeout(r,70));}
  browser=await chromium.launch({executablePath:process.env.INDEXWELL_CHROMIUM||undefined,args:['--no-sandbox']});
  const {page,spine,value,events}=await open({viewport:{width:1360,height:1000},permissions:['clipboard-read','clipboard-write']});
  const rail=spine.getByRole('group',{name:'Revision spine',exact:true}), slider=spine.getByRole('slider',{name:'Revision position',exact:true});
  const detail=spine.getByRole('region',{name:'Revision detail',exact:true});
  assert.equal((await value()).selectedId,'sign-off');
  await rail.press('Home');
  assert.equal((await value()).selectedId,'first-proof');
  await rail.press('End');
  assert.equal((await value()).selectedId,'sign-off');
  assert.equal((await events()).at(-1).source,'keyboard');
  await slider.press('ArrowLeft');
  assert.equal((await value()).selectedId,'registration');
  await spine.getByRole('button',{name:'Next revision',exact:true}).press('Enter');
  assert.equal((await value()).selectedId,'sign-off');
  assert(await detail.isVisible());

  const hit=spine.locator('.scrub');await hit.scrollIntoViewIfNeeded();
  const area=await hit.boundingBox(),y=area.y+area.height/2;
  const start=area.x+area.width*.86,end=area.x+area.width*.12;
  const n=(await events()).length;
  await page.mouse.move(start,y);await page.mouse.down();await page.mouse.move(end,y,{steps:8});
  await spine.locator('[data-preview]').first().waitFor();
  assert.equal((await value()).selectedId,'sign-off');
  assert.equal((await events()).length,n);
  await page.keyboard.press('Escape');await page.mouse.up();
  assert.equal((await value()).selectedId,'sign-off');
  assert.equal((await events()).length,n);
  await page.mouse.move(start,y);await page.mouse.down();await page.mouse.move(end,y,{steps:8});await page.mouse.up();
  assert.equal((await value()).selectedId,'first-proof');
  assert.deepEqual((await events()).slice(n).map(({selectedId,source})=>({selectedId,source})),[{selectedId:'first-proof',source:'pointer'}]);

  await spine.evaluate(e=>{
    e.revisions=[{id:'literal',label:'<em>Literal label</em>',date:'Dec 16',summary:'<b>Metadata, not markup</b>',changes:['Keep this text']}];
    const value=e.value;value.revisions[0].changes.push('Not a stored line');
  });
  assert.equal((await value()).revisions[0].changes.length,1);
  assert.match(await detail.textContent(),/<b>Metadata, not markup<\/b>/);
  assert.equal(await detail.locator('b').count(),0);

  const mobile=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const prev=mobile.spine.getByRole('button',{name:'Previous revision',exact:true});
  await prev.scrollIntoViewIfNeeded();
  const rect=await prev.boundingBox();
  await mobile.page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
  assert.equal((await mobile.value()).selectedId,'registration');
  assert.equal(await mobile.page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
  console.log('Revision Spine: keyboard, provisional scrub, Escape, commit, safe text and 390px touch passed.');
}finally{await browser?.close();server?.kill();}
