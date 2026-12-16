import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const port=Number(process.env.INDEXWELL_DATE_PORT??4416);
const base=process.env.INDEXWELL_URL??`http://127.0.0.1:${port}/`;
const host=process.env.INDEXWELL_URL?null:spawn(process.execPath,['scripts/serve.mjs','dist'],{stdio:'ignore',env:{...process.env,PORT:String(port)}});
let browser;
const errors=[];
async function open(options){
  const page=await (await browser.newContext(options)).newPage();
  page.on('pageerror',e=>errors.push(e.message));
  assert((await page.goto(base))?.ok());
  if(options.permissions?.includes('clipboard-read')){
    await page.getByRole('button',{name:'Copy date span install command',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#copy-shelf-date-span-status')?.textContent==='Install command copied.');
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'npm install @brajesh31-dev/shelf-date-span@1.0.0');
  }
  await page.getByRole('link',{name:/Try filtering dates/}).click();
  await page.evaluate(()=>customElements.whenDefined('iw-shelf-date-span'));
  const span=page.locator('iw-shelf-date-span');
  await span.evaluate(e=>{
    window.dateEvidence=[];
    document.addEventListener('shelfdatespanchange',ev=>window.dateEvidence.push({
      ...ev.detail, frozen:Object.isFrozen(ev.detail)&&Object.isFrozen(ev.detail.range),
    }));
  });
  return {page,span,start:span.getByLabel('Start date',{exact:true}),end:span.getByLabel('End date',{exact:true}),
    apply:span.getByRole('button',{name:'Apply date span',exact:true}),reset:span.getByRole('button',{name:'Reset date span',exact:true}),
    rail:span.getByRole('group',{name:'Brush date window',exact:true}),
    value:()=>span.evaluate(e=>e.value),draft:()=>span.evaluate(e=>e.draftRange),events:()=>page.evaluate(()=>window.dateEvidence),
  };
}
try{
  for(let i=0;;i++){try{if((await fetch(base)).ok)break;}catch(e){if(i===49)throw e;}if(i===49)throw Error('No preview server');await new Promise(r=>setTimeout(r,70));}
  browser=await chromium.launch({executablePath:process.env.INDEXWELL_CHROMIUM||undefined,args:['--no-sandbox']});
  const d=await open({viewport:{width:1360,height:1000},permissions:['clipboard-read','clipboard-write']});
  const initial=await d.value();
  assert.deepEqual(initial.range,{start:'2026-02-03',end:'2026-04-21'});
  const first=initial.range.start;
  await d.end.fill(first);
  assert.deepEqual(await d.draft(),{start:first,end:first});
  assert.deepEqual((await d.value()).range,initial.range);
  assert.equal((await d.events()).length,0);
  const expected=initial.records.filter(x=>x.date===first).map(x=>x.id);
  const countText=await d.span.locator('output[aria-label="Preview count"]').innerText();
  assert.equal(Number(countText.match(/\d+/)?.[0]),expected.length);
  await d.apply.press('Enter');
  assert.deepEqual((await d.value()).range,{start:first,end:first});
  assert.deepEqual((await d.value()).results.map(x=>x.id),expected);
  assert.equal((await d.events()).length,1);
  assert.equal((await d.events())[0].action,'apply');
  assert.equal((await d.events())[0].frozen,true);

  await d.start.fill('2026-03-01');
  assert(await d.apply.isDisabled());
  assert.equal((await d.events()).length,1);
  assert.deepEqual((await d.value()).range,{start:first,end:first});
  await d.reset.press('Enter');
  assert.deepEqual((await d.value()).range,initial.range);
  assert.equal((await d.events()).at(-1).action,'reset');
  const track=d.rail.locator('.track');
  await track.scrollIntoViewIfNeeded();
  const r=await track.boundingBox();assert(r);
  const y=r.y+r.height/2;
  await d.page.mouse.move(r.x+r.width*.23,y);
  await d.page.mouse.down();
  await d.page.mouse.move(r.x+r.width*.65,y,{steps:8});
  assert.notDeepEqual(await d.draft(),initial.range);
  assert.deepEqual((await d.value()).range,initial.range);
  await d.page.keyboard.press('Escape');
  await d.page.mouse.up();
  assert.deepEqual(await d.draft(),initial.range);
  assert.equal((await d.events()).length,2);
  await d.page.mouse.move(r.x+r.width*.28,y);
  await d.page.mouse.down();
  await d.page.mouse.move(r.x+r.width*.70,y,{steps:8});
  await d.page.mouse.up();
  const brushed=await d.draft();
  assert.notDeepEqual(brushed,initial.range);
  assert.deepEqual((await d.value()).range,initial.range);
  assert.equal((await d.events()).length,2);
  await d.apply.click();
  assert.deepEqual((await d.value()).range,brushed);
  assert.equal((await d.events()).length,3);

  const m=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await m.end.fill(first);
  await m.apply.scrollIntoViewIfNeeded();
  const hit=await m.apply.boundingBox();assert(hit);
  await m.page.touchscreen.tap(hit.x+hit.width/2,hit.y+hit.height/2);
  assert.deepEqual((await m.value()).range,{start:first,end:first});
  assert.deepEqual((await m.value()).results.map(x=>x.id),expected);
  assert.equal((await m.events()).length,1);
  assert.equal(await m.page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
  console.log('Shelf Date Span: inclusive boundaries, keyboard Apply/reset, brush Escape and commit, and 390px touch verified.');
}finally{await browser?.close();host?.kill();}
