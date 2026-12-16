import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const port=Number(process.env.INDEXWELL_CITATION_PORT??4415);
const base=process.env.INDEXWELL_URL??`http://127.0.0.1:${port}/`;
const host=process.env.INDEXWELL_URL?null:spawn(process.execPath,['scripts/serve.mjs','dist'],{stdio:'ignore',env:{...process.env,PORT:String(port)}});
let browser;
const errors=[];
async function open(options,mode){
  const page=await (await browser.newContext(options)).newPage();
  if(mode==='deny')await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
      writeText:()=>Promise.reject(new DOMException('Permission denied in this test','NotAllowedError')),
    }});
  });
  if(mode==='defer')await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:value=>new Promise(resolve=>{
      window.pendingCitationCopy={value,resolve};
    })}});
  });
  page.on('pageerror',e=>errors.push(e.message));
  assert((await page.goto(base))?.ok());
  if(options.permissions?.includes('clipboard-read')){
    await page.getByRole('button',{name:'Copy citation install command',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#copy-citation-slip-status')?.textContent==='Install command copied.');
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'npm install @brajesh31-dev/citation-slip@1.0.0');
  }
  await page.getByRole('link',{name:/Try the citation slip/}).click();
  await page.evaluate(()=>customElements.whenDefined('iw-citation-slip'));
  const slip=page.locator('iw-citation-slip');
  await slip.evaluate(e=>{
    window.slipEvidence={formats:[],copies:[]};
    document.addEventListener('citationslipformatchange',ev=>window.slipEvidence.formats.push(ev.detail));
    document.addEventListener('citationslipcopy',ev=>window.slipEvidence.copies.push(ev.detail));
  });
  return {
    page,slip,format:slip.getByRole('combobox',{name:'Citation format',exact:true}),
    copy:slip.getByRole('button',{name:'Copy citation',exact:true}),
    text:slip.getByRole('textbox',{name:'Citation text',exact:true}),
    value:()=>slip.evaluate(e=>e.value),evidence:()=>page.evaluate(()=>window.slipEvidence),
  };
}
try{
  for(let i=0;;i++){try{if((await fetch(base)).ok)break;}catch(e){if(i===49)throw e;}if(i===49)throw Error('No preview server');await new Promise(r=>setTimeout(r,70));}
  browser=await chromium.launch({executablePath:process.env.INDEXWELL_CHROMIUM||undefined,args:['--no-sandbox']});
  const d=await open({viewport:{width:1360,height:1000},permissions:['clipboard-read','clipboard-write']});
  assert.equal((await d.value()).format,'research-note');
  assert.match(await d.text.evaluate(e=>e.value),/Coastal field guide/);
  await d.page.evaluate(()=>navigator.clipboard.writeText('unchanged before deliberate copy'));
  await d.format.press('End');
  assert.equal((await d.value()).format,'markdown-link');
  assert.match((await d.value()).text,/https:\/\/example\.org\/archive\/coastal-guide/);
  assert.equal(await d.page.evaluate(()=>navigator.clipboard.readText()),'unchanged before deliberate copy');
  assert.deepEqual((await d.evidence()).formats.map(x=>x.format),['markdown-link']);
  await d.copy.press('Enter');
  await d.page.waitForFunction(()=>window.slipEvidence.copies.length===1);
  assert.equal(await d.page.evaluate(()=>navigator.clipboard.readText()),(await d.value()).text);
  assert.equal((await d.evidence()).copies[0].method,'clipboard');
  await d.slip.evaluate(e=>{e.record={id:'literal',title:'<b>Literal</b>',url:'javascript:void(0)'};});
  const output=await d.text.evaluate(e=>e.value);
  assert.match(output,/Literal/);
  assert.equal((await d.value()).record.title,'<b>Literal</b>');
  assert.equal(await d.slip.locator('b').filter({hasText:'Literal'}).count(),0);
  assert.doesNotMatch(output,/javascript:/i);
  assert.equal((await d.evidence()).formats.length,1);
  assert.equal((await d.evidence()).copies.length,1);

  const racy=await open({viewport:{width:1024,height:860}},'defer');
  const original=await racy.value();
  await racy.copy.press('Enter');
  await racy.page.waitForFunction(()=>Boolean(window.pendingCitationCopy));
  assert.equal(await racy.page.evaluate(()=>window.pendingCitationCopy.value),original.text);
  await racy.slip.evaluate(e=>{e.record={id:'next',title:'A different document'};});
  await racy.page.evaluate(()=>window.pendingCitationCopy.resolve());
  await racy.page.waitForFunction(()=>window.slipEvidence.copies.length===1);
  const raceCopy=(await racy.evidence()).copies[0];
  assert.equal(raceCopy.text,original.text);
  assert.equal(raceCopy.record.id,original.record.id);
  assert.notEqual((await racy.value()).text,raceCopy.text);

  const m=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'},'deny');
  await m.format.selectOption('catalog-label');
  assert.equal((await m.value()).format,'catalog-label');
  await m.copy.scrollIntoViewIfNeeded();
  const r=await m.copy.boundingBox();assert(r);
  await m.page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
  await m.slip.locator('[data-fallback]').waitFor({state:'visible'});
  assert.equal((await m.evidence()).copies.length,0);
  const select=m.slip.getByRole('button',{name:'Select citation',exact:true});
  await select.press('Enter');
  const selection=await m.text.evaluate(e=>({start:e.selectionStart,end:e.selectionEnd,length:e.value.length}));
  assert.equal(selection.start,0);assert.equal(selection.end,selection.length);
  assert.equal(await m.page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
  console.log('Citation Slip: keyboard format selection, deliberate clipboard copy, safe text, and 390px denied-clipboard manual fallback verified.');
}finally{await browser?.close();host?.kill();}
