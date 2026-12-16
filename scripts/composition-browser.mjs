import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const port=Number(process.env.INDEXWELL_COMPOSE_PORT??4486);
const base=process.env.INDEXWELL_URL??`http://127.0.0.1:${port}/`;
const url=new URL('examples/compose/',base).href;
const host=process.env.INDEXWELL_URL?null:spawn(process.execPath,['scripts/serve.mjs','dist'],{stdio:'ignore',env:{...process.env,PORT:String(port)}});
let browser;
try {
  for(let i=0;;i++){
    try{if((await fetch(url)).ok)break;}catch(e){if(i===49)throw e;}
    if(i===49)throw Error('No example preview');
    await new Promise(r=>setTimeout(r,70));
  }
  browser=await chromium.launch({executablePath:process.env.INDEXWELL_CHROMIUM||undefined,args:['--no-sandbox']});
  for(const options of [{viewport:{width:1360,height:900}},{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}]){
    const page=await(await browser.newContext(options)).newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    assert((await page.goto(url))?.ok());
    const dates=page.locator('iw-shelf-date-span'), basket=page.locator('iw-archive-selection-basket');
    await dates.getByLabel('End date',{exact:true}).fill('2026-03-17');
    assert.equal(await basket.getByRole('checkbox',{name:'Reading route',exact:true}).count(),1);
    await dates.getByRole('button',{name:'Apply date span',exact:true}).press('Enter');
    assert.equal(await basket.getByRole('checkbox',{name:'Reading route',exact:true}).count(),0);
    await basket.getByRole('checkbox',{name:'Edition proof',exact:true}).press('Space');
    await basket.getByRole('button',{name:'Hand off selection',exact:true}).press('Enter');
    assert.equal(await page.locator('#handoff').innerText(),'Ready for a local review: Edition proof.');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),options.viewport.width);
    assert.deepEqual(errors,[]);
  }
  console.log('Composition: committed date filter and shortlist handoff verified on desktop and at 390 CSS pixels.');
} finally {
  await browser?.close();
  host?.kill();
}
