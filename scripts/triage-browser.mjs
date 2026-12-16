import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const port=Number(process.env.INDEXWELL_TRIAGE_PORT??4410);
const base=process.env.INDEXWELL_URL??`http://127.0.0.1:${port}/`;
const server=process.env.INDEXWELL_URL?null:spawn(process.execPath,['scripts/serve.mjs','dist'],{stdio:'ignore',env:{...process.env,PORT:String(port)}});
const records=[
  {id:'docket',title:'Opening docket',subtitle:'First check',lane:'inbox'},
  {id:'revisions',title:'Review notes',subtitle:'Awaiting changes',lane:'needs-work'},
  {id:'proof',title:'Press proof',subtitle:'Cleared by editor',lane:'cleared'},
];
const errors=[];
let browser;

async function open(options){
  const page=await (await browser.newContext(options)).newPage();
  page.on('pageerror',e=>errors.push(e.message));
  const response=await page.goto(base);
  assert(response?.ok());
  if(options.permissions?.includes('clipboard-read')){
    await page.getByRole('button',{name:'Copy triage install command',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#copy-review-triage-status')?.textContent==='Install command copied.');
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'npm install @brajesh31-dev/review-triage-tray@1.0.0');
  }
  await page.getByRole('link',{name:/Try document triage/}).click();
  await page.evaluate(()=>customElements.whenDefined('iw-review-triage-tray'));
  const tray=page.locator('iw-review-triage-tray');
  await tray.evaluate((e,value)=>{
    window.moves=[];
    document.addEventListener('reviewtriagechange',e=>window.moves.push(e.detail));
    e.records=value;
  },records);
  return {page,tray,events:()=>page.evaluate(()=>window.moves),value:()=>tray.evaluate(e=>e.value)};
}

try{
  for(let i=0;;i++){try{if((await fetch(base)).ok)break;}catch(e){if(i===49)throw e;}if(i===49)throw Error('No preview server');await new Promise(r=>setTimeout(r,70));}
  browser=await chromium.launch({executablePath:process.env.INDEXWELL_CHROMIUM||undefined,args:['--no-sandbox']});
  const {page,tray,value,events}=await open({viewport:{width:1360,height:1000},permissions:['clipboard-read','clipboard-write']});
  const inbox=tray.getByRole('region',{name:'Inbox',exact:true});
  const cleared=tray.getByRole('region',{name:'Cleared',exact:true});
  const option=tray.getByRole('combobox',{name:'Move Opening docket',exact:true});
  const undo=tray.getByRole('button',{name:'Undo last move',exact:true});
  assert.equal((await events()).length,0);
  assert.equal((await value()).canUndo,false);
  assert(await inbox.getByRole('button',{name:'Drag Opening docket',exact:true}).isVisible());

  await option.selectOption('cleared');
  assert.equal((await value()).records.find(r=>r.id==='docket').lane,'cleared');
  assert(await cleared.getByRole('button',{name:'Drag Opening docket',exact:true}).isVisible());
  assert.deepEqual((await events()).map(({action,id,from,to})=>({action,id,from,to})),[{action:'move',id:'docket',from:'inbox',to:'cleared'}]);
  await undo.press('Enter');
  assert.equal((await value()).records.find(r=>r.id==='docket').lane,'inbox');
  assert.equal((await events()).at(-1).action,'undo');

  const origin=inbox.getByRole('button',{name:'Drag Opening docket',exact:true});
  await origin.scrollIntoViewIfNeeded();
  const a=await origin.boundingBox(), b=await cleared.boundingBox();
  const x=a.x+a.width/2,y=a.y+a.height/2,targetX=b.x+b.width/2,targetY=b.y+Math.min(b.height/2,95);
  const n=(await events()).length;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(targetX,targetY,{steps:8});
  assert.equal((await value()).records.find(r=>r.id==='docket').lane,'inbox');
  await page.keyboard.press('Escape');await page.mouse.up();
  assert.equal((await events()).length,n);
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(targetX,targetY,{steps:8});await page.mouse.up();
  assert.equal((await value()).records.find(r=>r.id==='docket').lane,'cleared');
  assert.deepEqual((await events()).slice(n).map(({action,source,id})=>({action,source,id})),[{action:'move',source:'pointer',id:'docket'}]);

  const mobile=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await mobile.tray.getByRole('combobox',{name:'Move Review notes',exact:true}).selectOption('inbox');
  assert.equal((await mobile.value()).records.find(r=>r.id==='revisions').lane,'inbox');
  const mobileUndo=mobile.tray.getByRole('button',{name:'Undo last move',exact:true});
  await mobileUndo.scrollIntoViewIfNeeded();
  const c=await mobileUndo.boundingBox();
  await mobile.page.touchscreen.tap(c.x+c.width/2,c.y+c.height/2);
  assert.equal((await mobile.value()).records.find(r=>r.id==='revisions').lane,'needs-work');
  assert.equal(await mobile.page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
  console.log('Review Triage Tray: native move, real drag, cancellation, undo and 390px touch/reduced motion passed.');
}finally{await browser?.close();server?.kill();}
