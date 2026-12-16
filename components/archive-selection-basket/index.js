const clean=(value,max=110)=>typeof value==='string'?value.trim().slice(0,max):'';
const order=n=>String(n).padStart(2,'0');
const tag=(name,text='',className='')=>{const n=document.createElement(name);n.textContent=text;if(className)n.className=className;return n;};
const activation=e=>e.detail===0?'keyboard':e.pointerType==='touch'?'touch':'button';

export function normalizeArchiveRecords(value){
  const seen=new Set(), out=[];
  if(!Array.isArray(value))return out;
  for(const r of value){
    const id=clean(r?.id,80), title=clean(r?.title,82);
    if(!id||!title||seen.has(id))continue;
    seen.add(id);out.push({id,title,subtitle:clean(r.subtitle,110)});
    if(out.length===24)break;
  }
  return out;
}
export function normalizeBasketCapacity(value=6){
  const n=typeof value==='number'?value:typeof value==='string'&&value.trim()?Number(value):NaN;
  return Number.isFinite(n)?Math.max(1,Math.min(24,Math.trunc(n))):6;
}
export function normalizeBasketSelection(value,records,capacity=6){
  if(!Array.isArray(value))return [];
  const allowed=new Set(normalizeArchiveRecords(records).map(r=>r.id)), selected=new Set();
  const max=normalizeBasketCapacity(capacity);
  for(const id of value){
    if(allowed.has(id))selected.add(id);
    if(selected.size===max)break;
  }
  return [...selected];
}

const Base=globalThis.HTMLElement??class {};
export class ArchiveSelectionBasket extends Base {
  static observedAttributes=['capacity'];
  #records=[];#selected=[];#capacity=6;#history=[];#checks=new Map();
  #root;#catalog;#basket;#empty;#count;#notice;#status;#clear;#undo;#handoff;#motion;#events;#animation;
  constructor(){
    super();const root=this.attachShadow({mode:'open'});this.#root=root;
    root.innerHTML=`
     <style>
      :host{display:block;color:#29364a;--basket-sheet:#fff9e8;--basket-tray:#e0ecf0;--basket-rule:#adbdc8;--basket-blue:#355b7f;--basket-rust:#934d3b;--basket-ink:#29364a}
      *{box-sizing:border-box}.work{display:grid;grid-template-columns:minmax(0,1fr) minmax(15rem,.91fr);gap:12px;align-items:stretch}
      .catalog,.basket{min-width:0;border:1px solid var(--basket-rule);border-radius:4px;padding:clamp(10px,2vw,17px)}
      .catalog{background:#f4f6ee}.basket{position:relative;isolation:isolate;background:var(--basket-tray);box-shadow:inset 0 -3px #c1d6df}
      .basket::before{content:'';position:absolute;pointer-events:none;inset:6px;z-index:-1;border:1px dashed #a6becd;border-radius:4px}
      .stamp{margin:0 0 7px;color:var(--basket-blue);font:750 .63rem/1.4 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.09em}
      .work h2{margin:0 0 7px;font:italic 1.78rem/1 Georgia,serif;letter-spacing:-.045em}
      .hint,.need,.empty{margin:0 0 8px;color:#526171;font-size:.79rem;line-height:1.5}
      .catalog ul,.basket ol{display:grid;gap:5px;list-style:none;padding:0;margin:9px 0 10px}
      .catalog label{display:grid;grid-template-columns:21px minmax(0,1fr);gap:7px;align-items:start;min-height:44px;background:#fff9ea;border:1px solid #bec8c4;border-radius:3px;padding:6px 7px;cursor:pointer}
      .catalog label:has(input:checked){background:#eaf0ec;border-color:#91a8b8}
      input[type=checkbox]{margin:3px 0 0;width:17px;height:17px;accent-color:var(--basket-blue)}
      .catalog label b,.slip b{display:block;font-size:.83rem;line-height:1.35;overflow-wrap:anywhere}
      .catalog label small,.slip small{display:block;color:#566172;font-size:.71rem;line-height:1.36;overflow-wrap:anywhere}
      .head{display:flex;justify-content:space-between;align-items:start;gap:6px}
      .meter{padding:6px 7px;color:var(--basket-blue);background:#f7f3df;border:1px solid #a1b5c2;border-radius:2px;font:750 .69rem/1.2 ui-monospace,monospace;white-space:nowrap}
      .slip{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:5px 7px;align-items:center;min-height:55px;background:var(--basket-sheet);border:1px solid #a8bdc6;border-radius:2px;padding:4px 5px 4px 9px;box-shadow:0 2px 4px #3c566127}
      .slip::before{content:'';position:absolute;inset:4px auto 4px 3px;width:1px;background:var(--basket-blue)}
      .slip .number{padding:5px;color:var(--basket-blue);background:#e4ecec;border:1px solid #b2c5ca;font:750 .65rem ui-monospace,monospace}
      button{min-width:44px;min-height:44px;border:1px solid #a4b6be;border-radius:3px;background:#f8f6e9;color:var(--basket-blue);font:730 .73rem/1.3 system-ui,sans-serif;padding:5px 7px;cursor:pointer;-webkit-tap-highlight-color:#9b574226}
      .remove{font-size:.95rem;line-height:1}
      button[aria-disabled=true]{opacity:.55;cursor:default}
      :is(button,input):focus-visible{outline:2px solid var(--basket-rust);outline-offset:2px}
      .empty{padding:9px 6px;border:1px dashed #a1b4bf;border-radius:3px}
      .need[data-capacity=full]{color:#792f21;font-weight:750}
      .actions{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;border-top:1px solid #9eb5c4;padding-top:9px}
      .handoff{background:var(--basket-blue);color:#fffef2;border-color:#2f506f}
      output{display:block;min-height:1.25em;font-size:.8rem;font-weight:680;color:#345472;line-height:1.44;margin-top:6px}
      [hidden]{display:none!important}
      @media(max-width:625px){.work{grid-template-columns:minmax(0,1fr)}}
      @media(forced-colors:active){:is(button,input):focus-visible{outline:2px solid Highlight}.slip::before{background:ButtonText}}
     </style>
     <div class="work">
      <section class="catalog" aria-label="Available documents" part="catalog">
       <p class="stamp">Sorting station / intake</p><h2>Available documents.</h2>
       <p class="hint">Check documents to add them in the order you choose.</p><ul></ul>
       <p class="empty no-documents">No documents supplied.</p>
      </section>
      <section class="basket" aria-label="Selection basket" part="basket">
       <div class="head"><div><p class="stamp">Temporary shortlist</p><h2>Review basket.</h2></div><span class="meter"></span></div>
       <p class="need" id="basket-capacity" data-capacity="open"></p><ol></ol>
       <p class="empty basket-empty">Your basket is empty.</p>
       <div class="actions">
        <button class="clear" type="button" aria-disabled="true">Clear selection</button>
        <button class="undo" type="button" aria-disabled="true">Undo last selection</button>
        <button class="handoff" type="button" aria-disabled="true">Hand off selection</button>
       </div>
       <output role="status" aria-live="polite" aria-atomic="true"></output>
      </section>
     </div>`;
    this.#catalog=root.querySelector('.catalog ul');this.#basket=root.querySelector('.basket ol');
    this.#empty=root.querySelector('.basket-empty');this.#count=root.querySelector('.meter');this.#notice=root.querySelector('.need');this.#status=root.querySelector('output');
    this.#clear=root.querySelector('.clear');this.#undo=root.querySelector('.undo');this.#handoff=root.querySelector('.handoff');
    this.#motion=matchMedia('(prefers-reduced-motion: reduce)');
    this.#clear.addEventListener('click',e=>{if(this.#selected.length)this.#change([],'clear',null,activation(e));});
    this.#undo.addEventListener('click',e=>{
      const prior=this.#history.pop();if(!prior)return;
      this.#selected=prior;this.#render();this.#status.textContent='Previous selection restored.';
      this.#publish('archiveselectionchange',{action:'undo',id:null,source:activation(e)});
    });
    this.#handoff.addEventListener('click',e=>{
      if(!this.#selected.length)return;
      this.#status.textContent=`Handoff requested for ${this.#selected.length} ${this.#selected.length===1?'document':'documents'}.`;
      this.#publish('archiveselectionhandoff',{source:activation(e)});
    });
    this.#render();
  }
  connectedCallback(){
    this.#events=new AbortController();
    this.#motion.addEventListener('change',()=>{if(this.#motion.matches)this.#animation?.cancel();},{signal:this.#events.signal});
  }
  disconnectedCallback(){this.#events?.abort();this.#animation?.cancel();}
  attributeChangedCallback(name,oldValue,newValue){
    if(name==='capacity'&&oldValue!==newValue)this.capacity=newValue;
  }
  get records(){return this.#records.map(r=>({...r}));}
  set records(value){
    this.#records=normalizeArchiveRecords(value);
    this.#selected=normalizeBasketSelection(this.#selected,this.#records,this.#capacity);
    this.#history=[];this.#animation?.cancel();this.#renderCatalog();this.#render();
  }
  get capacity(){return this.#capacity;}
  set capacity(value){
    const capacity=normalizeBasketCapacity(value);
    if(capacity===this.#capacity)return;
    this.#capacity=capacity;this.#selected=normalizeBasketSelection(this.#selected,this.#records,capacity);
    this.#history=[];this.#animation?.cancel();this.#render();
  }
  get selectedIds(){return [...this.#selected];}
  set selectedIds(value){
    this.#selected=normalizeBasketSelection(value,this.#records,this.#capacity);
    this.#history=[];this.#animation?.cancel();this.#render();
  }
  get value(){
    return {records:this.records,selectedIds:this.selectedIds,selectedRecords:this.#selected.map(id=>({...this.#byId(id)})),
      capacity:this.#capacity,canUndo:this.#history.length>0};
  }
  #byId(id){return this.#records.find(r=>r.id===id);}
  #renderCatalog(){
    this.#checks.clear();this.#catalog.replaceChildren(...this.#records.map((r,i)=>{
      const li=tag('li'),label=tag('label'), input=tag('input'),title=tag('span');
      input.type='checkbox';input.setAttribute('aria-label',r.title);
      input.setAttribute('aria-describedby',`basket-capacity${r.subtitle?' available-'+i:''}`);
      title.append(tag('b',r.title));
      if(r.subtitle){const sub=tag('small',r.subtitle);sub.id=`available-${i}`;title.append(sub);}
      label.append(input,title);li.append(label);
      input.addEventListener('change',()=>{
        if(input.checked===this.#selected.includes(r.id))return;
        if(input.checked){
          if(this.#selected.length>=this.#capacity){
            input.checked=false;this.#status.textContent=`Basket full. Remove a document before adding ${r.title}.`;return;
          }
          this.#change([...this.#selected,r.id],'add',r.id,'form');
        }else this.#change(this.#selected.filter(id=>id!==r.id),'remove',r.id,'form');
      });
      this.#checks.set(r.id,input);return li;
    }));
  }
  #render(){
    const chosen=new Set(this.#selected);
    for(const [id,input] of this.#checks)input.checked=chosen.has(id);
    this.#root.querySelector('.no-documents').hidden=this.#records.length>0;
    const count=this.#selected.length, full=count===this.#capacity;
    this.#count.textContent=`${order(count)} / ${order(this.#capacity)}`;
    this.#count.setAttribute('aria-label',`${count} of ${this.#capacity} selected`);
    this.#notice.dataset.capacity=full?'full':'open';
    this.#notice.textContent=full?`Basket full at ${this.#capacity}. Remove a document before adding another.`:`${this.#capacity-count} of ${this.#capacity} positions available.`;
    const rows=this.#selected.map((id,i)=>{
      const r=this.#byId(id),li=tag('li','','slip'), number=tag('span',order(i+1),'number'), desc=tag('span');
      number.setAttribute('aria-hidden','true');desc.append(tag('b',r.title));if(r.subtitle)desc.append(tag('small',r.subtitle));
      const remove=tag('button','×','remove');remove.type='button';remove.setAttribute('aria-label',`Remove ${r.title}`);
      remove.addEventListener('click',e=>{
        this.#change(this.#selected.filter(x=>x!==id),'remove',id,activation(e));
        this.#checks.get(id)?.focus({preventScroll:true});
      });
      li.append(number,desc,remove);return li;
    });
    this.#basket.replaceChildren(...rows);this.#empty.hidden=count>0;
    this.#clear.setAttribute('aria-disabled',String(!count));this.#handoff.setAttribute('aria-disabled',String(!count));
    this.#undo.setAttribute('aria-disabled',String(!this.#history.length));
  }
  #change(next,action,id,source){
    this.#history.push(this.selectedIds);if(this.#history.length>20)this.#history.shift();
    this.#selected=next;this.#animation?.cancel();this.#render();
    const title=this.#byId(id)?.title;
    if(action==='add'){
      this.#status.textContent=`${title} added to the basket.`;
      if(!this.#motion.matches)this.#animation=this.#basket.lastElementChild.animate([
        {transform:'translate3d(-8px,-10px,0) rotate(-2deg)',opacity:.65},
        {transform:'translate3d(0,2px,0)',opacity:1,offset:.78},
        {transform:'none',opacity:1}
      ],{duration:205,easing:'cubic-bezier(.2,.74,.33,1)'});
    }else this.#status.textContent=action==='remove'?`${title} removed from the basket.`:'Selection cleared.';
    this.#publish('archiveselectionchange',{action,id,source});
  }
  #publish(name,extra){
    const value=this.value;
    for(const list of [value.records,value.selectedRecords]){
      list.forEach(Object.freeze);Object.freeze(list);
    }
    Object.freeze(value.selectedIds);
    this.dispatchEvent(new CustomEvent(name,{bubbles:true,composed:true,detail:Object.freeze({...value,...extra})}));
  }
}
if(globalThis.customElements&&!customElements.get('iw-archive-selection-basket'))customElements.define('iw-archive-selection-basket',ArchiveSelectionBasket);
