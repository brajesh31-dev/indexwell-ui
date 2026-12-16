import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';

const port=Number(process.env.INDEXWELL_EDITION_PORT??4417);
const base=process.env.INDEXWELL_URL??`http://127.0.0.1:${port}/`;
const host=process.env.INDEXWELL_URL?null:spawn(process.execPath,['scripts/serve.mjs','dist'],{stdio:'ignore',env:{...process.env,PORT:String(port)}});
const errors=[];
let browser;
async function open(options){
  const page=await (await browser.newContext(options)).newPage();
  page.on('pageerror',e=>errors.push(e.message));
  assert((await page.goto(base))?.ok());
  if(options.permissions?.includes('clipboard-read')){
    await page.getByRole('button',{name:'Copy edition install command',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#copy-edition-proof-status')?.textContent==='Install command copied.');
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'npm install @brajesh31-dev/edition-proof@1.0.0');
  }
  await page.getByRole('link',{name:/Try comparing editions/}).click();
  await page.evaluate(()=>customElements.whenDefined('iw-edition-proof'));
  const proof=page.locator('iw-edition-proof');
  await proof.evaluate(e=>{
    window.proofEvidence=[];
    document.addEventListener('editionprooffilter',ev=>window.proofEvidence.push({...ev.detail,frozen:Object.isFrozen(ev.detail)}));
  });
  return {page,proof,filter:proof.getByRole('checkbox',{name:'Show changes only',exact:true}),
    next:proof.getByRole('button',{name:'Next difference',exact:true}),
    value:()=>proof.evaluate(e=>e.value),events:()=>page.evaluate(()=>window.proofEvidence),
  };
}
try{
  for(let i=0;;i++){try{if((await fetch(base)).ok)break;}catch(e){if(i===49)throw e;}if(i===49)throw Error('No preview server');await new Promise(r=>setTimeout(r,70));}
  browser=await chromium.launch({executablePath:process.env.INDEXWELL_CHROMIUM||undefined,args:['--no-sandbox']});
  const d=await open({viewport:{width:1360,height:1000},permissions:['clipboard-read','clipboard-write']});
  assert(await d.proof.getByRole('columnheader',{name:'Before',exact:true}).isVisible());
  assert(await d.proof.getByRole('columnheader',{name:'After',exact:true}).isVisible());
  assert.equal(await d.proof.evaluate(e=>typeof e.before),'function');
  assert.equal(await d.proof.evaluate(e=>typeof e.after),'function');
  const initial=await d.value();
  const row=title=>initial.rows.find(x=>x.label===title);
  assert.equal(row('Title').status,'unchanged');
  assert.equal(row('Call number').status,'changed');
  assert.equal(row('Former shelf').after,null);
  assert.equal(row('Former shelf').status,'removed');
  assert.equal(row('Abstract').before,'');
  assert.equal(row('Abstract').status,'changed');
  assert.equal(row('Rights note').before,null);
  assert.equal(row('Rights note').status,'added');
  await d.filter.press('Space');
  assert.equal((await d.value()).changesOnly,true);
  assert.deepEqual((await d.value()).rows,initial.rows);
  assert.equal(await d.proof.getByRole('rowheader',{name:'Title',exact:true}).count(),0);
  const events=await d.events();
  assert.equal(events.length,1);
  assert.equal(events[0].changesOnly,true);
  assert.equal(events[0].frozen,true);

  await d.next.press('Enter');
  const focus=await d.proof.evaluate(e=>e.shadowRoot.activeElement?.textContent?.trim());
  assert.match(focus,/Call number/);
  assert.equal((await d.events()).length,1);
  await d.proof.evaluate(e=>{
    const data=e.value;data.rows[0].label='Leaked';
    e.beforeFields=[{id:'test',label:'Literal',value:'<b>Not markup</b>'}];
    e.afterFields=[{id:'test',label:'Literal',value:''}];
  });
  const updated=(await d.value()).rows[0];
  assert.equal(updated.label,'Literal');
  assert.equal(updated.before,'<b>Not markup</b>');
  assert.equal(updated.after,'');
  assert.equal(updated.status,'changed');
  assert.equal(await d.proof.locator('b').filter({hasText:'Not markup'}).count(),0);
  assert.equal((await d.events()).length,1);

  const m=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await m.filter.scrollIntoViewIfNeeded();
  const r=await m.filter.boundingBox();assert(r);
  await m.page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
  assert.equal((await m.value()).changesOnly,true);
  assert.equal((await m.events()).length,1);
  assert.equal(await m.page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
  console.log('Edition Proof: native comparison semantics, blank versus missing, keyboard navigation, literal text, and 390px touch verified.');
}finally{await browser?.close();host?.kill();}
