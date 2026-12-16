const clean=(value,max=100)=>typeof value==='string'?value.trim().slice(0,max):'';
const bounds=(n,min,max)=>Math.max(min,Math.min(max,n));
const order=n=>String(n).padStart(2,'0');
export function normalizeRevisionList(value){
  const out=[],ids=new Set();
  if(!Array.isArray(value))return out;
  for(const item of value){
    const id=clean(item?.id,80),label=clean(item?.label,64);
    if(!id||!label||ids.has(id))continue;
    ids.add(id);
    out.push({id,label,date:clean(item.date,50),summary:clean(item.summary,230),
      changes:Array.isArray(item.changes)?item.changes.map(s=>clean(s,140)).filter(Boolean).slice(0,8):[]});
    if(out.length===24)break;
  }
  return out;
}
export function projectRevisionIndex(x,left,width,count){
  const size=Number.isFinite(count)?Math.max(0,Math.trunc(count)):0;
  if(!size)return -1;
  if(!Number.isFinite(x)||!Number.isFinite(left)||!Number.isFinite(width)||width<=0)return 0;
  return Math.round(bounds((x-left)/width,0,1)*(size-1));
}

const Base=globalThis.HTMLElement??class {};
const make=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};

export class RevisionSpine extends Base {
  #revisions=[];#index=-1;#gesture;#revisionPreview=-1;#root;#panel;#scrub;#track;#tab;#tabs;#range;#prior;#next;#status;#window;#animation;
  constructor(){
    super();const root=this.attachShadow({mode:'open'});this.#root=root;
    root.innerHTML=`
     <style>
      :host{display:block;color:#2c3448;--spine-paper:#fbf8ed;--spine-ink:#2c3448;--spine-blue:#3b567d;--spine-rust:#934a3a;--spine-rule:#b9c7cf;--spine-cloth:#dce8ec}
      *{box-sizing:border-box}
      .register{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(16rem,.9fr);gap:12px;align-items:stretch}
      .spine,.detail{border:1px solid var(--spine-rule);border-radius:4px;min-width:0;padding:clamp(12px,2.1vw,19px)}
      .spine{position:relative;background:var(--spine-cloth);box-shadow:inset 6px 0 #9fb5c8,inset 8px 0 #f2f2ec;background-image:radial-gradient(#91aab143 .6px,transparent .6px);background-size:12px 12px}
      .eyebrow{font:750 .62rem/1.44 ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--spine-blue);margin:0 0 7px}
      .spine h2,.detail h2{font:italic 1.82rem/.98 Georgia,serif;margin:0 0 8px;letter-spacing:-.055em;overflow-wrap:anywhere}
      .read{font-size:.81rem;line-height:1.55;color:#566270;margin:0 0 9px}
      .scrub{padding:13px 13px 2px;border:1px solid #9fb4c2;border-radius:3px;background:#e9efed;touch-action:pan-y;user-select:none;cursor:ew-resize}
      .scrub[data-preview]{outline:1px solid #9e5a4a;outline-offset:1px}
      .track{position:relative;height:38px;border-top:1px solid #668299;margin:14px 3px 0}
      .track::before,.track::after{content:'';position:absolute;inset:6px 0 auto;height:1px;background:#9db2bd}
      .track::after{inset:13px 0 auto;background:#c3d0d1}
      .ticks{display:flex;justify-content:space-between;align-items:start;position:absolute;inset:-5px 0 0;pointer-events:none}
      .ticks span{width:1px;height:13px;background:#69869b}
      .ticks span:only-child{position:absolute;left:50%}.ticks span:nth-child(2n){height:10px}.ticks span[data-active]{width:2px;background:#8c4537;height:16px}
      .token{position:absolute;z-index:1;left:var(--progress,0%);top:-17px;transform:translateX(-50%);pointer-events:none}
      .token span{display:grid;place-items:center;width:28px;height:34px;background:#8e4b3b;color:#fff9e6;border:1px solid #673b34;border-radius:2px;box-shadow:0 2px 4px #3a2c313e;font:750 .67rem ui-monospace,monospace}
      .token span::after{content:'';position:absolute;top:34px;left:13px;height:9px;width:1px;background:#8e4b3b}
      .scrub[data-preview] .token span{background:#754031;box-shadow:0 4px 8px #3a2c3158}
      .labels{display:flex;justify-content:space-between;gap:6px;color:#516575;font:650 .63rem/1.35 ui-monospace,monospace;padding:0 0 8px}
      .labels span{overflow-wrap:anywhere}.labels span+span{text-align:right}
      .controls{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:11px}
      .controls button{min-height:44px;padding:6px 8px;border:1px solid #98aeba;border-radius:3px;background:var(--spine-paper);color:var(--spine-blue);font:700 .75rem/1.34 system-ui,sans-serif;cursor:pointer}
      .controls button[aria-disabled=true]{opacity:.52;cursor:default}
      .range{display:block;font-weight:720;font-size:.77rem;margin:8px 0 0}
      .range input{display:block;width:100%;min-height:44px;margin:0;accent-color:var(--spine-blue)}
      .detail{background:var(--spine-paper);color:var(--spine-ink);box-shadow:inset 3px 0 #ebd9be}
      .detail[data-preview]{border-color:#ad7667}.detail[data-preview] .eyebrow{color:var(--spine-rust)}
      .detail p,.detail li{overflow-wrap:anywhere}
      .date{color:var(--spine-rust);font:750 .68rem/1.4 ui-monospace,monospace;letter-spacing:.06em;margin:4px 0 8px}
      .description{font-size:.84rem;line-height:1.55;color:#535b64;margin:0 0 9px}
      .changes{border-top:1px solid #dbd4c2;margin:0;padding:7px 0 0 17px;color:#505b62;font-size:.8rem;line-height:1.55}
      .changes li::marker{color:var(--spine-rust)}.changes li+li{margin-top:4px}
      .state{display:inline-block;margin:10px 0 0;padding:5px 7px;background:#e9eee7;color:var(--spine-blue);font:750 .64rem/1.3 ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase}
      .detail[data-preview] .state{background:#f0dfd3;color:var(--spine-rust)}
      .sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
      :is(button,input,[tabindex]):focus-visible{outline:2px solid var(--spine-rust);outline-offset:2px}
      @media(max-width:655px){.register{grid-template-columns:minmax(0,1fr)}}
      @media(forced-colors:active){.token span,:is(button,input,[tabindex]):focus-visible{outline:2px solid Highlight}}
     </style>
     <div class="register">
      <section class="spine" aria-label="Revision controls" part="register">
       <p class="eyebrow">Bound register / lineage</p><h2>Turn back a revision.</h2>
       <p class="read" id="spine-help">Drag across the spine to preview. Release to keep the revision, or press Escape to return.</p>
       <div class="scrub" role="group" tabindex="0" aria-label="Revision spine" aria-describedby="spine-help" part="track">
        <div class="track" aria-hidden="true"><div class="ticks"></div><div class="token"><span>—</span></div></div>
        <div class="labels" aria-hidden="true"><span></span><span></span></div>
       </div>
       <label class="range">Revision position <input type="range" min="0" max="0" value="0" step="1"></label>
       <div class="controls"><button type="button" class="prior" aria-disabled="true">Previous revision</button><button type="button" class="next" aria-disabled="true">Next revision</button></div>
      </section>
      <section class="detail" aria-label="Revision detail" part="detail"></section>
     </div>
     <span class="sr" role="status" aria-atomic="true"></span>`;
    this.#panel=root.querySelector('.detail');this.#scrub=root.querySelector('.scrub');this.#track=root.querySelector('.track');
    this.#tab=root.querySelector('.token');this.#tabs=root.querySelector('.ticks');this.#range=root.querySelector('input');
    this.#prior=root.querySelector('.prior');this.#next=root.querySelector('.next');this.#status=root.querySelector('.sr');
    this.#prior.addEventListener('click',()=>this.#commit(this.#index-1,'button'));
    this.#next.addEventListener('click',()=>this.#commit(this.#index+1,'button'));
    this.#range.addEventListener('input',()=>this.#commit(Number(this.#range.value),'form'));
    this.#scrub.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&this.#gesture){e.preventDefault();e.stopPropagation();this.#end(false);return;}
      const step={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
      if(step===undefined&&e.key!=='Home'&&e.key!=='End')return;
      e.preventDefault();
      const next=e.key==='Home'?0:e.key==='End'?this.#revisions.length-1:this.#index+step;
      this.#commit(next,'keyboard');
    });
    this.#scrub.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||!this.#revisions.length||this.#gesture)return;
      const r=this.#track.getBoundingClientRect();if(!r.width)return;
      this.#scrub.setPointerCapture(e.pointerId);this.#scrub.focus({preventScroll:true});
      this.#gesture={id:e.pointerId,startX:e.clientX,startY:e.clientY,left:r.left,width:r.width,axis:null,
        source:e.pointerType==='touch'?'touch':'pointer'};
      if(e.pointerType!=='touch')this.#preview(e.clientX);
    });
    this.#scrub.addEventListener('pointermove',e=>{
      const g=this.#gesture;if(g?.id!==e.pointerId)return;
      const dx=e.clientX-g.startX,dy=e.clientY-g.startY;
      if(!g.axis&&Math.hypot(dx,dy)>7)g.axis=Math.abs(dx)>Math.abs(dy)*1.13?'horizontal':'vertical';
      if(g.axis==='vertical'){if(this.#revisionPreview!==-1)this.#resetPreview();return;}
      if(g.axis==='horizontal'||g.source!=='touch')this.#preview(e.clientX);
    });
    this.#scrub.addEventListener('pointerup',e=>{
      const g=this.#gesture;if(g?.id!==e.pointerId)return;
      if(g.axis!=='vertical')this.#preview(e.clientX);
      this.#end(g.axis!=='vertical');
    });
    for(const name of ['pointercancel','lostpointercapture'])this.#scrub.addEventListener(name,e=>{
      if(this.#gesture?.id===e.pointerId)this.#end(false);
    });
    this.#renderTicks();this.#sync();
  }
  connectedCallback(){
    this.#window=new AbortController();
    window.addEventListener('resize',()=>{if(this.#gesture)this.#end(false);},{passive:true,signal:this.#window.signal});
  }
  disconnectedCallback(){this.#end(false);this.#window?.abort();this.#animation?.cancel();}
  get revisions(){return this.#revisions.map(r=>({...r,changes:[...r.changes]}));}
  set revisions(value){
    const old=this.selectedId;this.#end(false);this.#revisions=normalizeRevisionList(value);
    const preserved=this.#revisions.findIndex(r=>r.id===old);
    this.#index=preserved===-1?this.#revisions.length-1:preserved;
    this.#renderTicks();this.#sync();
  }
  get selectedId(){return this.#revisions[this.#index]?.id??null;}
  set selectedId(id){const i=this.#revisions.findIndex(r=>r.id===id);if(i!==-1)this.#commit(i);}
  get value(){return {revisions:this.revisions,selectedId:this.selectedId,index:this.#index};}
  #renderTicks(){
    this.#tabs.replaceChildren(...this.#revisions.map(()=>make('span')));
    const captions=this.#root.querySelectorAll('.labels span');
    captions[0].textContent=this.#revisions[0]?.date||'Oldest';
    captions[1].textContent=this.#revisions.at(-1)?.date||'Latest';
  }
  #progress(index){
    return this.#revisions.length<2 ? .5 : Math.max(0,index)/(this.#revisions.length-1);
  }
  #sync(){
    this.#tab.style.setProperty('--progress',`${this.#progress(this.#index)*100}%`);
    this.#tab.firstElementChild.textContent=this.#index===-1?'—':order(this.#index+1);
    this.#range.max=String(Math.max(0,this.#revisions.length-1));this.#range.value=String(Math.max(0,this.#index));this.#range.disabled=this.#revisions.length<2;
    this.#range.setAttribute('aria-valuetext',this.#index<0?'No revisions':`${this.#revisions[this.#index].label}, ${this.#index+1} of ${this.#revisions.length}`);
    this.#prior.setAttribute('aria-disabled',String(this.#index<1));this.#next.setAttribute('aria-disabled',String(this.#index<0||this.#index===this.#revisions.length-1));
    this.#updateTick(this.#index);this.#show(this.#index,false);
  }
  #updateTick(index){
    for(const [i,tick] of Array.from(this.#tabs.children).entries())tick.toggleAttribute('data-active',i===index);
  }
  #show(index,preview){
    const revision=this.#revisions[index];
    this.#panel.toggleAttribute('data-preview',preview);
    const label=make('p',preview?'REVISION PREVIEW / RELEASE TO SET':`REVISION ${index<0?'—':order(index+1)} / ${order(this.#revisions.length)}`,'eyebrow');
    if(!revision){this.#panel.replaceChildren(label,make('h2','No revisions yet'),make('p','Add a revision history to inspect the document lineage.','description'));return;}
    const bits=[label,make('h2',revision.label)];
    if(revision.date)bits.push(make('p',revision.date,'date'));
    if(revision.summary)bits.push(make('p',revision.summary,'description'));
    if(revision.changes.length){const list=make('ul','','changes');list.append(...revision.changes.map(s=>make('li',s)));bits.push(list);}
    bits.push(make('p',preview?'Provisional / not yet selected':'Selected / read only','state'));
    this.#panel.replaceChildren(...bits);
  }
  #preview(x){
    const g=this.#gesture;if(!g)return;
    const count=this.#revisions.length;
    const position=count<2 ? .5 : bounds((x-g.left)/g.width,0,1);
    const index=projectRevisionIndex(x,g.left,g.width,count);
    this.#scrub.setAttribute('data-preview','');
    this.#tab.style.transform=`translate3d(calc(-50% + ${((position-this.#progress(this.#index))*g.width).toFixed(2)}px),0,0)`;
    if(index===this.#revisionPreview)return;
    this.#revisionPreview=index;
    this.#tab.firstElementChild.textContent=order(index+1);
    this.#updateTick(index);this.#show(index,true);
  }
  #resetPreview(){
    this.#scrub.removeAttribute('data-preview');this.#tab.style.removeProperty('transform');
    if(this.#revisionPreview!==-1){this.#revisionPreview=-1;this.#sync();}
  }
  #end(commit){
    const g=this.#gesture;if(!g)return;
    const pending=this.#revisionPreview;
    this.#gesture=undefined;this.#resetPreview();
    if(this.#scrub.hasPointerCapture(g.id))this.#scrub.releasePointerCapture(g.id);
    if(commit&&pending!==-1)this.#commit(pending,g.source);
  }
  #commit(index,source){
    if(this.#gesture)this.#end(false);
    if(!this.#revisions.length)return;
    const i=bounds(index,0,this.#revisions.length-1);
    if(i===this.#index)return;
    this.#index=i;this.#sync();
    if(!source)return;
    const revision=this.#revisions[i];
    this.#status.textContent=`${revision.label} selected. Revision ${i+1} of ${this.#revisions.length}.`;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      this.#animation?.cancel();
      this.#animation=this.#panel.animate([{transform:'translateX(3px)',opacity:.8},{transform:'none',opacity:1}],{duration:150,easing:'ease-out'});
    }
    this.dispatchEvent(new CustomEvent('revisionspinechange',{bubbles:true,composed:true,detail:{...this.value,source}}));
  }
}
if(globalThis.customElements&&!customElements.get('iw-revision-spine'))customElements.define('iw-revision-spine',RevisionSpine);
