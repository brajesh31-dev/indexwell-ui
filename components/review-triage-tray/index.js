export const TRIAGE_LANES=Object.freeze(['inbox','needs-work','cleared']);
const lanes=new Set(TRIAGE_LANES), labels={'inbox':'Inbox','needs-work':'Needs work','cleared':'Cleared'};
const clean=(value,max=110)=>typeof value==='string'?value.trim().slice(0,max):'';

export function normalizeTriageRecords(value){
  const out=[], ids=new Set();
  if(!Array.isArray(value))return out;
  for(const item of value){
    const id=clean(item?.id,80),title=clean(item?.title,68);
    if(!id||!title||ids.has(id))continue;
    ids.add(id);
    out.push({id,title,subtitle:clean(item.subtitle),lane:lanes.has(item.lane)?item.lane:'inbox'});
    if(out.length===24)break;
  }
  return out;
}

export function moveTriageRecords(value,id,to){
  const records=normalizeTriageRecords(value), record=records.find(r=>r.id===id);
  if(record&&lanes.has(to)) record.lane=to;
  return records;
}

const Base=globalThis.HTMLElement??class {};
const element=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};

export class ReviewTriageTray extends Base {
  #records=[]; #history=[]; #root; #surface; #output; #undo; #laneNodes=new Map(); #cards=new Map(); #session; #window; #animation;
  constructor(){
    super();
    const root=this.attachShadow({mode:'open'});this.#root=root;
    root.innerHTML=`
     <style>
      :host{display:block;color:#283244;--triage-ink:#283244;--triage-rule:#b7c5cb;--triage-blue:#3b5b79;--triage-rust:#924d3d;--triage-paper:#fffcf2;--triage-tray:#e6edf0}
      *{box-sizing:border-box}.routing{border:1px solid var(--triage-rule);background:#f4f6f3;padding:clamp(11px,2.6vw,23px);min-width:0}
      .head,.bottom{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
      .head{border-bottom:1px solid var(--triage-rule);padding-bottom:7px;margin-bottom:15px}
      .head p,.lane-tag,.bottom p{margin:0;color:var(--triage-blue);font:750 .65rem/1.45 ui-monospace,monospace;letter-spacing:.10em;text-transform:uppercase}
      button,select{font:inherit;color:var(--triage-ink)}:is(button,select):focus-visible{outline:2px solid var(--triage-rust);outline-offset:2px}
      .undo{min-height:44px;padding:6px 10px;background:var(--triage-paper);border:1px solid var(--triage-rule);border-radius:3px;color:var(--triage-blue);font-weight:700;font-size:.81rem;cursor:pointer}
      .undo[aria-disabled=true]{opacity:.55;cursor:default}
      .lanes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
      .lane{position:relative;min-width:0;padding:10px 8px 12px;min-height:171px;background:var(--triage-tray);border:1px solid #90a8b8;border-radius:8px;box-shadow:inset 0 1px 2px #4260785c,inset 0 -2px #b9cbd5}
      .lane:nth-child(2){background:#ece8df;border-color:#b3957c;box-shadow:inset 0 1px 2px #77594455,inset 0 -2px #cdb8a0}.lane:nth-child(3){background:#e7ecea;border-color:#a1b3b3;box-shadow:inset 0 1px 2px #576d705c,inset 0 -2px #c2d2d1}
      .lane header{display:flex;align-items:center;justify-content:space-between;gap:5px;padding:0 2px 7px;border-bottom:1px solid #839bb15f}
      .lane h2{margin:0;font:italic 1.38rem/1.05 Georgia,serif;letter-spacing:-.04em}
      .count,.lane-tag{font:700 .66rem/1.34 ui-monospace,monospace;color:#4c5d6b}.lane-tag{display:block;margin-bottom:3px}
      .list{display:grid;gap:6px;margin:6px 0 0;padding:0;list-style:none}
      .card{min-width:0;background:var(--triage-paper);border:1px solid #adbec8;border-radius:3px;box-shadow:0 2px 4px #253d4b20;padding:6px}
      .card[data-dragging]{opacity:.44;outline:1px dashed var(--triage-blue)}
      .lane[data-target]{outline:2px solid var(--triage-rust);outline-offset:2px}
      .lane[data-target]::after{content:'Release to route';position:absolute;inset:-6px 6px auto auto;display:block;color:#fffaf0;background:#894737;padding:3px 5px;border-radius:2px;font:750 .56rem/1.2 ui-monospace,monospace;z-index:1}
      .file{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:3px 4px;align-items:start}
      .file h3{font-size:.89rem;line-height:1.27;margin:5px 0 1px;overflow-wrap:anywhere}.file p{color:#5b646e;font-size:.72rem;line-height:1.32;margin:3px 0 1px;overflow-wrap:anywhere}
      .grip{display:grid;place-items:center;min-height:44px;width:44px;border:1px solid #adc0ca;border-radius:3px;background:#eaf0ef;color:var(--triage-blue);cursor:grab;touch-action:none;-webkit-tap-highlight-color:#94483724}
      .grip:active{cursor:grabbing}.grip svg{width:22px;height:22px}
      .route{width:100%;min-height:44px;margin-top:4px;border:1px solid #bacad0;background:#fafaf0;border-radius:2px;padding:4px;color:var(--triage-blue);font-size:.72rem}
      .blank{display:grid;place-items:center;min-height:65px;margin:8px 0 2px;border:1px dashed #8ca3b0;border-radius:4px;color:#536574;font-size:.73rem}
      .bottom{border-top:1px solid var(--triage-rule);margin-top:14px;padding-top:8px}.bottom output{font-size:.82rem;font-weight:650;color:var(--triage-blue);line-height:1.44}
      .help{margin:8px 0 0;color:#566570;font-size:.77rem;line-height:1.55}
      .ghost{position:fixed;top:0;left:0;z-index:5;pointer-events:none;max-width:min(234px,60vw);min-width:110px;will-change:transform;background:var(--triage-paper);border:1px solid #8d5445;border-radius:3px;padding:7px 9px;color:var(--triage-ink);box-shadow:0 9px 17px #314a5844;font-size:.89rem;font-weight:750;overflow-wrap:anywhere}
      .ghost small{display:block;color:var(--triage-rust);font:750 .56rem/1.25 ui-monospace,monospace;letter-spacing:.07em;padding-bottom:4px}
      [hidden]{display:none!important}
      @media(max-width:615px){
        .lanes{grid-template-columns:minmax(0,1fr);gap:9px}.lane{min-height:99px;padding:5px 6px 5px}.lane header{padding-bottom:5px}
        .lane-tag{display:inline;margin-right:4px}.lane h2{font-size:1.16rem;display:inline}.file{min-width:0}.file h3{margin-top:2px}.file p{margin-top:1px}
        .card{display:grid;grid-template-columns:minmax(0,1fr) minmax(92px,.62fr);align-items:center;gap:4px;padding:3px}
        .route{width:100%;margin-top:0}.list{margin-top:4px}.blank{min-height:30px;margin:3px 0}
      }
      @media(forced-colors:active){.lane[data-target],:is(button,select):focus-visible{outline-color:Highlight}.grip svg{color:ButtonText}}
     </style>
     <div class="routing">
      <div class="head"><p>Review routing / three bins</p><button type="button" class="undo" aria-disabled="true">Undo last move</button></div>
      <div class="lanes" part="lanes"></div>
      <div class="bottom"><output aria-live="polite" aria-atomic="true">Routing desk ready.</output><p>Editorial docket</p></div>
      <p class="help" id="triage-help">Pull a docket by its stamp grip, or use its Move list. Escape cancels a drag. Undo restores the previous bin.</p>
     </div>
     <div class="ghost" hidden aria-hidden="true"></div>`;
    this.#surface=root.querySelector('.lanes');this.#output=root.querySelector('output');this.#undo=root.querySelector('.undo');
    this.#undo.addEventListener('click',e=>this.#undoMove(e.detail===0?'keyboard':'form'));
    for(const [i,lane] of TRIAGE_LANES.entries()){
      const section=element('section','','lane');section.setAttribute('aria-label',labels[lane]);section.dataset.lane=lane;
      const header=element('header'), name=element('div'), counter=element('span','00','count');
      counter.setAttribute('aria-label','0 records');
      const tag=element('span','0'+(i+1)+' / BIN','lane-tag');tag.setAttribute('aria-hidden','true');
      const title=element('h2',labels[lane]);name.append(tag,title);header.append(name,counter);
      const list=element('ul','','list'), blank=element('p','No records','blank');section.append(header,list,blank);
      this.#surface.append(section);this.#laneNodes.set(lane,{section,list,blank,counter});
    }
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&this.#session){
        e.preventDefault();e.stopPropagation();this.#finish(false,true);
      }
    });
    this.#render();
  }
  connectedCallback(){
    this.#window=new AbortController();
    const options={passive:true,signal:this.#window.signal};
    window.addEventListener('resize',()=>{if(this.#session)this.#finish(false,true);},options);
    window.addEventListener('scroll',()=>{if(this.#session)this.#finish(false,true);},{...options,capture:true});
  }
  disconnectedCallback(){
    this.#finish(false);this.#window?.abort();this.#animation?.cancel();
  }
  get records(){return this.#records.map(r=>({...r}));}
  set records(value){
    this.#finish(false);this.#records=normalizeTriageRecords(value);this.#history=[];this.#render();
  }
  get value(){return {records:this.records,canUndo:this.#history.length>0};}
  move(id,lane){return this.#moveRecord(id,lane);}
  undo(){return this.#undoMove();}
  #render(){
    const ids=new Set(this.#records.map(r=>r.id));
    for(const [id,card] of this.#cards)if(!ids.has(id)){card.li.remove();this.#cards.delete(id);}
    for(const record of this.#records){
      if(!this.#cards.has(record.id))this.#cards.set(record.id,this.#buildCard(record.id));
      const card=this.#cards.get(record.id);
      card.title.textContent=record.title;card.subtitle.textContent=record.subtitle;
      card.grip.setAttribute('aria-label',`Drag ${record.title}`);
      card.select.setAttribute('aria-label',`Move ${record.title}`);
      card.select.value=record.lane;
    }
    for(const [lane,{list,blank,counter}] of this.#laneNodes){
      const docket=this.#records.filter(record=>record.lane===lane);
      docket.forEach((r,i)=>{
        const li=this.#cards.get(r.id).li;
        if(list.children[i]!==li)list.insertBefore(li,list.children[i]??null);
      });
      blank.hidden=docket.length>0;counter.textContent=String(docket.length).padStart(2,'0');
      counter.setAttribute('aria-label',`${docket.length} records`);
    }
    this.#undo.setAttribute('aria-disabled',String(!this.#history.length));
  }
  #buildCard(id){
    const li=element('li','','card'), body=element('div','','file'), copy=element('div'), title=element('h3'),subtitle=element('p');
    copy.append(title,subtitle);
    const grip=element('button','','grip');grip.type='button';grip.setAttribute('aria-describedby','triage-help');
    grip.innerHTML='<svg viewBox="0 0 26 26" fill="none" aria-hidden="true"><path d="M5 4h16v18H5zM8 7h10v12H8z" stroke="currentColor" stroke-width="1.05"/><path d="M10 11h6m-6 4h6M2 8v3m0 4v3m22-10v3m0 4v3" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>';
    body.append(copy,grip);
    const select=element('select','','route');
    for(const lane of TRIAGE_LANES){
      const option=element('option',labels[lane]);option.value=lane;select.append(option);
    }
    li.append(body,select);
    select.addEventListener('change',()=>this.#moveRecord(id,select.value,'form',select));
    grip.addEventListener('click',e=>{
      // A keyboard or stationary click takes the same user to the native equivalent.
      if(e.detail===0||!grip.dataset.justDragged)select.focus();
      delete grip.dataset.justDragged;
    });
    grip.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||this.#session)return;
      const record=this.#records.find(r=>r.id===id);if(!record)return;
      delete grip.dataset.justDragged;
      grip.setPointerCapture(e.pointerId);grip.focus({preventScroll:true});
      this.#session={id,pointer:e.pointerId,grip,li,startX:e.clientX,startY:e.clientY,from:record.lane,to:null,active:false,
        source:e.pointerType==='touch'?'touch':'pointer',bounds:[...this.#laneNodes].map(([lane,node])=>[lane,node.section.getBoundingClientRect()])};
    });
    grip.addEventListener('pointermove',e=>{
      const move=this.#session;if(!move||move.pointer!==e.pointerId)return;
      if(!move.active&&Math.hypot(e.clientX-move.startX,e.clientY-move.startY)<6)return;
      if(!move.active){
        move.active=true;move.li.setAttribute('data-dragging','');
        const card=this.#root.querySelector('.ghost'), current=this.#records.find(r=>r.id===id), label=element('small','Docket in transfer');
        card.replaceChildren(label,document.createTextNode(current.title));card.hidden=false;
      }
      this.#preview(e.clientX,e.clientY);
    });
    grip.addEventListener('pointerup',e=>{
      const g=this.#session;if(g?.pointer!==e.pointerId)return;
      if(g.active)this.#preview(e.clientX,e.clientY);
      this.#finish(true);
    });
    for(const name of ['pointercancel','lostpointercapture'])grip.addEventListener(name,e=>{
      if(this.#session?.pointer===e.pointerId)this.#finish(false,true);
    });
    return {li,title,subtitle,select,grip};
  }
  #preview(x,y){
    const move=this.#session;
    const target=move.bounds.find(([,r])=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)?.[0]??null;
    const ghost=this.#root.querySelector('.ghost');
    ghost.style.transform=`translate3d(${Math.max(0,Math.min(x+10,window.innerWidth-Math.min(234,window.innerWidth*.6)-8))}px,${Math.max(0,y-43)}px,0) rotate(-3deg)`;
    if(target===move.to)return;
    if(move.to)this.#laneNodes.get(move.to).section.removeAttribute('data-target');
    move.to=target;
    if(target&&target!==move.from)this.#laneNodes.get(target).section.setAttribute('data-target','');
  }
  #finish(commit,announceCancel=false){
    const m=this.#session;if(!m)return;
    this.#session=undefined;m.li.removeAttribute('data-dragging');
    if(m.to)this.#laneNodes.get(m.to).section.removeAttribute('data-target');
    this.#root.querySelector('.ghost').hidden=true;
    if(m.active)m.grip.dataset.justDragged='true';
    if(m.grip.hasPointerCapture(m.pointer))m.grip.releasePointerCapture(m.pointer);
    if(commit&&m.active&&m.to&&m.to!==m.from)this.#moveRecord(m.id,m.to,m.source,m.grip);
    else if(m.active&&announceCancel)this.#output.textContent='Move canceled. Docket returned to its bin.';
  }
  #moveRecord(id,to,source,focus){
    if(this.#session)this.#finish(false);
    const record=this.#records.find(r=>r.id===id);
    if(!record||!lanes.has(to)||record.lane===to)return false;
    const from=record.lane;record.lane=to;
    this.#history.push({id,from,to});if(this.#history.length>20)this.#history.shift();
    this.#render();focus?.focus({preventScroll:true});
    if(source)this.#commit('move',source,record,from,to);
    return true;
  }
  #undoMove(source){
    if(this.#session)this.#finish(false);
    const last=this.#history.pop();if(!last)return false;
    const record=this.#records.find(r=>r.id===last.id);if(!record)return false;
    const from=record.lane;record.lane=last.from;this.#render();
    if(source)this.#commit('undo',source,record,from,last.from);
    return true;
  }
  #commit(action,source,record,from,to){
    this.#output.textContent=`${record.title} ${action==='undo'?'returned':'moved'} to ${labels[to]}.`;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      this.#animation?.cancel();
      this.#animation=this.#cards.get(record.id).li.animate([{transform:'translateY(-5px)',opacity:.72},{transform:'none',opacity:1}],{duration:160,easing:'cubic-bezier(.22,.7,.33,1)'});
    }
    this.dispatchEvent(new CustomEvent('reviewtriagechange',{bubbles:true,composed:true,detail:{...this.value,action,source,id:record.id,from,to}}));
  }
}
if(globalThis.customElements&&!customElements.get('iw-review-triage-tray'))customElements.define('iw-review-triage-tray',ReviewTriageTray);
