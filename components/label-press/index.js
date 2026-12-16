const clean=(value,max=100)=>typeof value==='string'?value.trim().slice(0,max):'';
const source=e=>e.detail===0?'keyboard':e.pointerType==='touch'?'touch':'button';
const make=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
const seq=n=>String(n).padStart(2,'0');

export function normalizePressLabels(value){
  const seen=new Set(), out=[];
  if(!Array.isArray(value))return out;
  for(const item of value){
    const id=clean(item?.id,80), title=clean(item?.title,52);
    if(!id||!title||seen.has(id))continue;
    seen.add(id);out.push({id,title,description:clean(item.description,110)});
    if(out.length===24)break;
  }
  return out;
}
export function normalizePressRecord(value){
  const id=clean(value?.id,80), title=clean(value?.title,88);
  return id&&title?{id,title,subtitle:clean(value.subtitle,116)}:null;
}
export function normalizeActiveLabelIds(value,labels){
  if(!Array.isArray(value))return [];
  const ids=new Set(value.filter(v=>typeof v==='string'));
  return normalizePressLabels(labels).filter(label=>ids.has(label.id)).map(label=>label.id);
}

const Base=globalThis.HTMLElement??class {};
export class LabelPress extends Base {
  #record=null;#labels=[];#active=new Set();#history=[];#buttons=new Map();#root;#rail;#recordTitle;#recordSubtitle;#current;#empty;#status;#undo;#plate;#stamp;#impression;#animation;#motion;#events;
  constructor(){
    super();const root=this.attachShadow({mode:'open'});this.#root=root;
    root.innerHTML=`
     <style>
      :host{display:block;color:#2d3448;--label-paper:#fff3c9;--label-board:#fbf7e5;--label-ink:#2d3448;--label-blue:#345587;--label-rust:#964937;--label-rule:#c7b88e}
      *{box-sizing:border-box}.desk{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(15rem,.85fr);gap:11px;align-items:stretch}
      .vocabulary,.current{padding:clamp(11px,2.1vw,20px);border:1px solid var(--label-rule);border-radius:4px;min-width:0}
      .vocabulary{background:var(--label-paper);background-image:radial-gradient(#a18c493c .55px,transparent .55px);background-size:13px 13px}
      .current{background:var(--label-board);box-shadow:inset 4px 0 #e9d9ab}
      .eyebrow,.code{color:var(--label-blue);font:750 .65rem/1.4 ui-monospace,monospace;letter-spacing:.105em;text-transform:uppercase;margin:0 0 7px}
      h2{font:italic 1.8rem/1 Georgia,serif;letter-spacing:-.045em;margin:0 0 6px;overflow-wrap:anywhere}
      .lead,.subtitle,.empty{color:#57606d;font-size:.82rem;line-height:1.48;margin:0 0 11px;overflow-wrap:anywhere}
      .grid{display:grid;gap:7px;grid-template-columns:repeat(2,minmax(0,1fr))}
      .label{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 6px;align-items:start;text-align:left;padding:8px 7px;border:1px solid #aaad9c;border-radius:2px;min-height:66px;background:#fff9df;color:var(--label-ink);font:inherit;cursor:pointer}
      .label:hover{border-color:var(--label-blue)}.label:active{box-shadow:inset 0 2px 3px #6b654641}
      .label:disabled{opacity:.6;cursor:default}
      .label .emblem{background:#e8edf0;color:var(--label-blue);display:grid;place-items:center;min-width:25px;height:27px;border:1px solid #a6b9c8;font:750 .65rem ui-monospace,monospace}
      .label strong{display:block;font-size:.79rem;line-height:1.27;color:var(--label-blue);overflow-wrap:anywhere}
      .label .hint,.label .mark{display:block;font-size:.66rem;line-height:1.34;margin-top:2px;overflow-wrap:anywhere;color:#59636b}
      .label .mark{color:var(--label-blue);font:750 .56rem/1.25 ui-monospace,monospace;letter-spacing:.045em;text-transform:uppercase;margin-top:4px}
      .label[aria-pressed=true]{background:#e8edf0;border-color:#7692ac}
      .label[aria-pressed=true] .emblem{color:#f7f7ec;background:var(--label-blue);border-color:#36547d}
      .label[aria-pressed=true] .mark{color:#654138}
      button{-webkit-tap-highlight-color:#9b574230}
      button:focus-visible{outline:2px solid var(--label-rust);outline-offset:2px}
      .record{border-bottom:1px solid #d5c89f;padding-bottom:5px;margin-bottom:10px}
      .stack{margin:7px 0 12px;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:5px}
      .stack li{background:#e6edf0;border:1px solid #9db3c5;color:#344f76;padding:5px 7px;border-radius:2px;font-size:.75rem;font-weight:700;overflow-wrap:anywhere}
      .station{display:grid;grid-template-columns:50px minmax(0,1fr);gap:8px;align-items:center;padding:5px 7px;min-height:55px;border-block:1px solid #d3c5a0;background:#f1e6c3}
      .stamp{display:block;block-size:38px;inline-size:44px;transform-origin:50% 88%;color:var(--label-rust)}
      .impression{color:var(--label-rust);font:750 .67rem/1.38 ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase;overflow-wrap:anywhere}
      .foot{margin-top:10px;display:flex;justify-content:space-between;align-items:center;gap:7px;flex-wrap:wrap}
      .foot output{color:#43556f;font-size:.79rem;line-height:1.45;font-weight:650}
      .undo{min-height:44px;background:#fdf6df;padding:6px 8px;border:1px solid #ac9b7a;border-radius:3px;color:var(--label-blue);font-weight:700;font-size:.76rem;cursor:pointer}
      .undo[aria-disabled=true]{opacity:.55;cursor:default}
      [hidden]{display:none!important}
      @media(max-width:630px){.desk{grid-template-columns:minmax(0,1fr)}}
      @media(max-width:360px){.grid{grid-template-columns:minmax(0,1fr)}}
      @media(forced-colors:active){button:focus-visible,.label[aria-pressed=true]{outline:2px solid Highlight}}
     </style>
     <div class="desk">
      <section class="vocabulary" aria-label="Controlled label vocabulary" part="vocabulary">
       <p class="eyebrow">Numbering bench / controlled terms</p><h2>Choose a label.</h2>
       <p class="lead">Press a term to apply or remove it from this file.</p>
       <div class="grid"></div><p class="empty no-labels">No vocabulary supplied.</p>
      </section>
      <section class="current" aria-label="Current labels" part="record">
       <div class="record"><p class="eyebrow">Selected file / current labels</p><h2></h2><p class="subtitle"></p></div>
       <ul class="stack"></ul><p class="empty no-active">No labels applied.</p>
       <div class="station" part="impression">
        <svg class="stamp" viewBox="0 0 52 43" fill="none" aria-hidden="true">
         <path d="M20 18v-7c0-4 2-7 6-7s6 3 6 7v7l8 5v6H12v-6z" fill="currentColor"/>
         <path d="M8 30h36v7H8z" fill="#6e4938" stroke="#633a30"/><path d="M12 40h28" stroke="currentColor" stroke-dasharray="3 2"/>
         <path d="M16 26h20" stroke="#fae5c3" stroke-width="1.2"/>
        </svg>
        <span class="impression" aria-hidden="true"></span>
       </div>
       <div class="foot"><output role="status" aria-live="polite" aria-atomic="true"></output><button type="button" class="undo" aria-disabled="true">Undo last action</button></div>
      </section>
     </div>`;
    this.#rail=root.querySelector('.grid');this.#recordTitle=root.querySelector('.record h2');this.#recordSubtitle=root.querySelector('.subtitle');
    this.#current=root.querySelector('.stack');this.#empty=root.querySelector('.no-active');this.#status=root.querySelector('output');
    this.#undo=root.querySelector('.undo');this.#plate=root.querySelector('.station');this.#stamp=root.querySelector('.stamp');this.#impression=root.querySelector('.impression');
    this.#undo.addEventListener('click',e=>this.#reverse(source(e)));
    this.#motion=matchMedia('(prefers-reduced-motion: reduce)');
    this.#impression.textContent='Numbering press / ready';this.#status.textContent='No file selected.';
    this.#render();
  }
  connectedCallback(){
    this.#events=new AbortController();
    this.#motion.addEventListener('change',()=>{if(this.#motion.matches)this.#animation?.cancel();},{signal:this.#events.signal});
  }
  disconnectedCallback(){this.#events?.abort();this.#animation?.cancel();}
  get record(){return this.#record?{...this.#record}:null;}
  set record(value){
    const next=normalizePressRecord(value), changed=next?.id!==this.#record?.id;
    this.#record=next;
    if(changed){
      this.#active.clear();this.#history=[];this.#animation?.cancel();
      this.#resetReceipt();
      this.#status.textContent=next?`${next.title} selected.`:'No file selected.';
    }
    this.#render();
  }
  get labels(){return this.#labels.map(l=>({...l}));}
  set labels(value){
    this.#labels=normalizePressLabels(value);
    this.#active=new Set(normalizeActiveLabelIds([...this.#active],this.#labels));
    this.#history=[];this.#animation?.cancel();this.#resetReceipt();
    this.#renderVocabulary();this.#render();
  }
  get activeLabelIds(){return this.#labels.filter(l=>this.#active.has(l.id)).map(l=>l.id);}
  set activeLabelIds(value){
    this.#active=new Set(this.#record?normalizeActiveLabelIds(value,this.#labels):[]);
    this.#history=[];this.#animation?.cancel();this.#resetReceipt();this.#render();
  }
  get value(){return {record:this.record,labels:this.labels,activeLabelIds:this.activeLabelIds,canUndo:this.#history.length>0};}
  toggleLabel(id){return this.#toggle(id);}
  undo(){return this.#reverse();}
  #renderVocabulary(){
    this.#buttons.clear();this.#rail.replaceChildren(...this.#labels.map((label,i)=>{
      const b=make('button','','label'), mark=make('span','','mark'), copy=make('span');
      b.type='button';b.setAttribute('aria-label',label.title);
      const emblem=make('span',seq(i+1),'emblem');emblem.setAttribute('aria-hidden','true');
      copy.append(make('strong',label.title));
      if(label.description){const hint=make('span',label.description,'hint');hint.id=`label-help-${i}`;copy.append(hint);b.setAttribute('aria-describedby',hint.id);}
      copy.append(mark);b.append(emblem,copy);
      b.addEventListener('click',e=>this.#toggle(label.id,source(e)));
      this.#buttons.set(label.id,{button:b,mark});
      return b;
    }));
  }
  #render(){
    this.#recordTitle.textContent=this.#record?.title||'No file selected';
    this.#recordSubtitle.textContent=this.#record?.subtitle||'';
    this.#recordSubtitle.hidden=!this.#record?.subtitle;
    this.#root.querySelector('.no-labels').hidden=this.#labels.length>0;
    const active=this.#labels.filter(l=>this.#active.has(l.id));
    this.#current.replaceChildren(...active.map(l=>make('li',l.title)));
    this.#empty.hidden=active.length>0;
    this.#undo.setAttribute('aria-disabled',String(!this.#history.length));
    for(const [id,{button,mark}] of this.#buttons){
      const pressed=this.#active.has(id);
      button.disabled=!this.#record;
      button.setAttribute('aria-pressed',String(pressed));
      mark.textContent=pressed?'Applied / press to remove':'Available / press to apply';
    }
  }
  #toggle(id,input){
    const label=this.#labels.find(l=>l.id===id);if(!label||!this.#record)return false;
    const before=this.#active.has(id),active=!before;
    if(active)this.#active.add(id);else this.#active.delete(id);
    this.#history.push({id,before});if(this.#history.length>20)this.#history.shift();
    this.#render();this.#commit(active?'apply':'remove',label,input,active);
    return true;
  }
  #reverse(input){
    const prior=this.#history.pop();if(!prior||!this.#record)return false;
    const label=this.#labels.find(l=>l.id===prior.id);if(!label)return false;
    if(prior.before)this.#active.add(prior.id);else this.#active.delete(prior.id);
    this.#render();this.#commit('undo',label,input,prior.before);
    return true;
  }
  #resetReceipt(){
    delete this.#plate.dataset.action;delete this.#plate.dataset.label;this.#impression.textContent='Numbering press / ready';
  }
  #commit(action,label,input,active){
    this.#plate.dataset.action=action;this.#plate.dataset.label=label.id;
    this.#impression.textContent=`${action==='undo'?'Undo / ':''}${active?'Applied':'Removed'} / ${label.title}`;
    if(!input)return;
    this.#status.textContent=`${action==='undo'?'Undo. ':''}${label.title} ${active?'applied to':'removed from'} ${this.#record.title}.`;
    if(!this.#motion.matches){
      this.#animation?.cancel();
      this.#animation=this.#stamp.animate([
        {transform:'translate3d(0,-8px,0) rotate(-3deg)',offset:0},
        {transform:'translate3d(0,3px,0) scaleY(.84)',offset:.45},
        {transform:'translate3d(0,-3px,0) rotate(1deg)',offset:.73},
        {transform:'none',offset:1}
      ],{duration:250,easing:'cubic-bezier(.24,.7,.33,1)'});
    }
    this.dispatchEvent(new CustomEvent('labelpresschange',{bubbles:true,composed:true,detail:{...this.value,action,id:label.id,source:input,active}}));
  }
}
if(globalThis.customElements&&!customElements.get('iw-label-press'))customElements.define('iw-label-press',LabelPress);
