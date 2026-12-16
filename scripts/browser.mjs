import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';

const port=Number(process.env.INDEXWELL_TEST_PORT ?? 4406);
const base=process.env.INDEXWELL_URL ?? `http://127.0.0.1:${port}/`;
const host=process.env.INDEXWELL_URL ? null : spawn(process.execPath,['scripts/serve.mjs','dist'],{
  stdio:'ignore',env:{...process.env,PORT:String(port)},
});
const errors=[];
let browser;

async function open(options){
  const context=await browser.newContext(options);
  const page=await context.newPage();
  page.on('pageerror',err=>errors.push(err.message));
  const response=await page.goto(base);
  assert(response?.ok(),'Gallery serves');
  const copy=page.getByRole('button',{name:'Copy install command',exact:true});
  if(options.permissions?.includes('clipboard-read')){
    await copy.click();
    await page.waitForFunction(()=>document.querySelector('#copy-folder-index-status')?.textContent==='Install command copied.');
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'npm install @brajesh31-dev/folder-index-rail@1.0.0');
    const release=page.getByRole('link',{name:'Release and checksum ↗',exact:true});
    assert.match(await release.getAttribute('href'),/releases\/tag\/folder-index-rail-v1\.0\.0$/);
  }
  await page.getByRole('link',{name:'Open the live demo ↗'}).click();
  await page.evaluate(()=>customElements.whenDefined('iw-folder-index-rail'));
  const widget=page.locator('iw-folder-index-rail');
  await widget.evaluate(e=>{
    window.events=[];
    document.addEventListener('folderindexchange',event=>window.events.push(event.detail));
  });
  return {page,widget,events:()=>page.evaluate(()=>window.events),value:()=>widget.evaluate(e=>e.value)};
}

try {
  for(let i=0;;i++){
    try{if((await fetch(base)).ok)break;}catch(e){if(i===49)throw e;}
    if(i===49)throw Error('No staged preview server');
    await new Promise(done=>setTimeout(done,70));
  }
  browser=await chromium.launch({executablePath:process.env.INDEXWELL_CHROMIUM || undefined,args:['--no-sandbox']});
  const desktop=await open({viewport:{width:1370,height:1000},permissions:['clipboard-read','clipboard-write']});
  const {page,widget,value,events}=desktop;
  const openButton=widget.getByRole('button',{name:'Open folder',exact:true});
  assert.equal((await value()).open,false);
  assert.equal(await widget.getByRole('button',{name:'Project brief',exact:true}).count(),0);
  await openButton.press('Space');
  await page.waitForFunction(()=>document.querySelector('iw-folder-index-rail').shadowRoot.activeElement?.getAttribute('aria-label')==='Project brief');
  const brief=widget.getByRole('button',{name:'Project brief',exact:true});
  await brief.press('ArrowRight');
  const proof=widget.getByRole('button',{name:'Press proof',exact:true});
  assert.equal(await proof.evaluate(e=>e.getRootNode().activeElement===e),true);
  assert.equal((await value()).selectedId,null,'Focusing a card is not selection');
  await proof.press('Enter');
  assert.equal((await value()).selectedId,'press-proof');
  assert.match(await widget.getByRole('region',{name:'Document detail'}).textContent(),/Press proof/);
  assert.equal(await proof.getAttribute('aria-pressed'),'true');
  await proof.press('Escape');
  assert.equal((await value()).open,false);
  assert.equal(await openButton.evaluate(e=>e.getRootNode().activeElement===e),true);
  assert.deepEqual((await events()).map(e=>[e.action,e.source]),[['open','keyboard'],['select','keyboard'],['close','keyboard']]);
  await openButton.click();
  assert.equal((await value()).selectedId,'press-proof','Reopening retains selection');

  const prior=(await events()).length;
  await widget.evaluate(e=>{
    const existing=e.files;
    e.files=[...existing,{id:'literal',title:'<b>Literal</b>',description:'<i>This stays text</i>'}];
    e.selectedId='literal';
    const snapshot=e.value;
    snapshot.files[3].title='Mutated';
  });
  const detail=widget.getByRole('region',{name:'Document detail'});
  assert.match(await detail.textContent(),/<i>This stays text<\/i>/);
  assert.equal(await detail.locator('i').count(),0);
  assert.equal((await value()).files.at(-1).title,'<b>Literal</b>');
  assert.equal((await events()).length,prior,'Programmatic writes do not emit user intent');
  await widget.getByRole('combobox',{name:'Jump to file'}).selectOption('project-brief');
  assert.equal((await value()).selectedId,'project-brief');

  const mobile=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  for(const name of ['Open folder','Review notes']){
    const control=mobile.widget.getByRole('button',{name,exact:true});
    await control.scrollIntoViewIfNeeded();
    const rect=await control.boundingBox();
    await mobile.page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
  }
  assert.equal((await mobile.value()).selectedId,'review-notes');
  assert.deepEqual((await mobile.events()).map(e=>e.action),['open','select']);
  assert.equal(await mobile.page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
  console.log('Gallery → native demo passes keyboard, focus, safe text, overflow chooser and 390px touch/reduced motion.');
}finally{
  await browser?.close();
  host?.kill();
}
