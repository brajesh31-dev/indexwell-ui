import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';

const port=Number(process.env.INDEXWELL_BASKET_PORT??4414);
const base=process.env.INDEXWELL_URL??`http://127.0.0.1:${port}/`;
const host=process.env.INDEXWELL_URL?null:spawn(process.execPath,['scripts/serve.mjs','dist'],{
  stdio:'ignore',env:{...process.env,PORT:String(port)},
});
const errors=[];
let browser;
async function open(options){
  const page=await (await browser.newContext(options)).newPage();
  page.on('pageerror',e=>errors.push(e.message));
  assert((await page.goto(base))?.ok());
  if(options.permissions?.includes('clipboard-read')){
    await page.getByRole('button',{name:'Copy basket install command',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#copy-archive-selection-basket-status')?.textContent==='Install command copied.');
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'npm install @brajesh31-dev/archive-selection-basket@1.0.0');
  }
  await page.getByRole('link',{name:/Try the selection basket/}).click();
  await page.evaluate(()=>customElements.whenDefined('iw-archive-selection-basket'));
  const basket=page.locator('iw-archive-selection-basket');
  await basket.evaluate(e=>{
    window.basketEvidence={changes:[],handoffs:[],frozen:[]};
    document.addEventListener('archiveselectionchange',ev=>window.basketEvidence.changes.push(ev.detail));
    document.addEventListener('archiveselectionhandoff',ev=>{
      window.basketEvidence.handoffs.push(ev.detail);
      window.basketEvidence.frozen.push(Object.isFrozen(ev.detail)&&Object.isFrozen(ev.detail.selectedIds));
    });
  });
  return {page,basket,value:()=>basket.evaluate(e=>e.value),evidence:()=>page.evaluate(()=>window.basketEvidence)};
}
const checkbox=(basket,name)=>basket.getByRole('checkbox',{name,exact:true});
const button=(basket,name)=>basket.getByRole('button',{name,exact:true});
try{
  for(let i=0;;i++){
    try{if((await fetch(base)).ok)break;}catch(e){if(i===49)throw e;}
    if(i===49)throw Error('No preview server');
    await new Promise(r=>setTimeout(r,70));
  }
  browser=await chromium.launch({executablePath:process.env.INDEXWELL_CHROMIUM||undefined,args:['--no-sandbox']});
  const {page,basket,value,evidence}=await open({viewport:{width:1360,height:1000},permissions:['clipboard-read','clipboard-write']});
  assert.equal((await value()).capacity,3);
  const initial=(await value()).selectedIds;
  assert.deepEqual(initial,['coastal-index']);
  await checkbox(basket,'Route map').press('Space');
  await checkbox(basket,'Press sheet').press('Space');
  const full=(await value()).selectedIds;
  assert.equal(full.length,3);
  assert.equal(full[0],'coastal-index');
  assert.equal((await value()).selectedRecords[1].title,'Route map');
  assert.equal((await value()).selectedRecords[2].title,'Press sheet');
  const last=checkbox(basket,'Rights note');
  await last.press('Space');
  assert.equal(await last.isChecked(),false);
  assert.deepEqual((await value()).selectedIds,full);
  assert.match(await basket.locator('[data-capacity]').innerText(),/full|limit|remove|3/i);
  assert.deepEqual((await evidence()).changes.map(x=>x.action),['add','add']);
  assert.equal((await evidence()).handoffs.length,0);

  await button(basket,'Remove Route map').press('Enter');
  assert.equal((await value()).selectedIds.length,2);
  assert(await checkbox(basket,'Rights note').isEnabled());
  await button(basket,'Undo last selection').press('Enter');
  assert.deepEqual((await value()).selectedIds,full);
  await button(basket,'Clear selection').press('Enter');
  assert.deepEqual((await value()).selectedIds,[]);
  assert(await button(basket,'Hand off selection').isDisabled());
  await button(basket,'Undo last selection').press('Enter');
  assert.deepEqual((await value()).selectedIds,full);

  const handoffUrl=page.url();
  const requests=[];
  page.on('request',req=>requests.push(req.url()));
  await button(basket,'Hand off selection').press('Enter');
  const output=await evidence();
  assert.deepEqual(output.changes.map(x=>x.action),['add','add','remove','undo','clear','undo']);
  assert.equal(output.handoffs.length,1);
  assert.deepEqual(output.handoffs[0].selectedIds,full);
  assert.deepEqual(output.frozen,[true]);
  assert.equal(page.url(),handoffUrl);
  assert.deepEqual(requests,[]);
  assert.deepEqual((await value()).selectedIds,full);
  await basket.evaluate(e=>{e.records=[{id:'literal',title:'<b>Literal</b>'}];});
  assert(await checkbox(basket,'<b>Literal</b>').isVisible());
  assert.equal(await basket.locator('label b').textContent(),'<b>Literal</b>');
  assert.equal(await basket.locator('label b b').count(),0);
  assert.equal((await evidence()).changes.length,6);

  const mobile=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const row=checkbox(mobile.basket,'Route map');
  await row.scrollIntoViewIfNeeded();
  const r=await row.boundingBox();assert(r);
  await mobile.page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
  assert.equal((await mobile.value()).selectedRecords[1].title,'Route map');
  assert.equal((await mobile.evidence()).changes.length,1);
  assert.equal(await mobile.page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
  console.log('Archive Selection Basket: ordered keyboard selection, capacity guard, remove/clear/undo, explicit local handoff, and 390px touch verified.');
}finally{await browser?.close();host?.kill();}
