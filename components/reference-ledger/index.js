const clean=(value,max=100)=>typeof value==='string'?value.trim().slice(0,max):'';
const origin=e=>e.detail===0?'keyboard':e.pointerType==='touch'?'touch':'button';
const tag=(name,text='',className='')=>{const n=document.createElement(name);n.textContent=text;if(className)n.className=className;return n;};

export function normalizeReferenceRecords(value){
  const seen=new Set(),out=[];
  if(!Array.isArray(value))return out;
  for(const r of value){
    const id=clean(r?.id,80),title=clean(r?.title,80);
    if(!id||!title||seen.has(id))continue;
    seen.add(id);out.push({id,title,subtitle:clean(r.subtitle,116)});
    if(out.length===24)break;
  }
  return out;
}

export function normalizeReferenceLinks(value,sources,targets){
  if(!Array.isArray(value))return [];
  const sourceIds=new Set(normalizeReferenceRecords(sources).map(r=>r.id));
  const targetIds=new Set(normalizeReferenceRecords(targets).map(r=>r.id));
  const used=new Set(),out=[];
  for(const row of value){
    if(!sourceIds.has(row?.sourceId)||!targetIds.has(row?.targetId)||used.has(row.sourceId))continue;
    used.add(row.sourceId);out.push({sourceId:row.sourceId,targetId:row.targetId});
    if(out.length===sourceIds.size)break;
  }
  return out;
}

const Base=globalThis.HTMLElement??class {};
export class ReferenceLedger extends Base {
  #sources=[];#targets=[];#links=new Map();#source=null;#target=null;#history=[];
  #root;#sourcePicker;#targetPicker;#bridge;#trace;#status;#linkButton;#unlinkButton;#undoButton;#receipt;#motion;#animation;#events;
  constructor(){
    super();const root=this.attachShadow({mode:'open'});this.#root=root;
    root.innerHTML=`
     <style>
      :host{display:block;color:#29374b;--ref-paper:#fbf7e8;--ref-table:#eef2eb;--ref-ink:#29374b;--ref-blue:#365e83;--ref-rust:#994b37;--ref-rule:#b8c5c6}
      *{box-sizing:border-box}.ledger{padding:clamp(11px,2.2vw,20px);border:1px solid var(--ref-rule);background:var(--ref-table);min-width:0}
      .grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(84px,.38fr) minmax(0,1fr);align-items:stretch;gap:5px}
      .entry{display:grid;align-content:start;min-width:0;background:var(--ref-paper);border:1px solid #aebcbf;border-radius:3px;padding:clamp(9px,1.8vw,15px);box-shadow:inset 3px 0 #e8dbbc}
      .entry[data-kind=target]{box-shadow:inset -3px 0 #d8e2e3;background:#f1f3ed}
      .code{font:750 .63rem/1.4 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.085em;color:var(--ref-blue);margin:0 0 7px}
      .entry h2,.archive h2{font:italic 1.57rem/1.02 Georgia,serif;letter-spacing:-.045em;margin:4px 0 5px;overflow-wrap:anywhere}
      label{display:block;color:#4d5c68;font-size:.75rem;font-weight:720;margin:2px 0 7px}
      select{display:block;width:100%;min-height:44px;margin-top:4px;padding:5px;border:1px solid #9db3bd;border-radius:2px;background:#fffbee;color:var(--ref-ink);font:inherit}
      .entry .subtitle{margin:0;color:#52616b;font-size:.78rem;line-height:1.43;overflow-wrap:anywhere}
      .bridge{position:relative;display:flex;align-items:center;justify-content:center;min-height:55px;text-align:center}
      .gutter{position:relative;display:block;width:100%;height:34px;isolation:isolate}
      .gutter::before{content:'';position:absolute;inset:16px 5px auto;border-top:1px dashed #8da8b6}
      .trace{position:absolute;inset:16px 5px auto;display:block;height:2px;background:var(--ref-blue);transform-origin:left center}
      .bridge[data-preview] .trace{background:none;border-top:2px dotted var(--ref-rust)}
      .bridge[data-state=unlinked] .trace{opacity:0}
      .gutter i{position:absolute;top:12px;width:9px;height:9px;border:2px solid #b17d69;background:#faf2df;border-radius:50%}
      .gutter .start{left:0}.gutter .end{right:0}
      .bridge[data-state=applied] .gutter i,.bridge[data-state=current] .gutter i{background:#9f5945;border-color:#874631}
      .bridge span.note{position:absolute;bottom:max(2px,calc(50% - 36px));left:0;right:0;color:#556273;font:750 .59rem/1.2 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.04em}
      .bridge[data-preview] span.note{color:var(--ref-rust)}
      .actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center;border-bottom:1px solid var(--ref-rule);padding:11px 0 9px}
      .actions button{min-height:44px;border:1px solid #a8babb;border-radius:3px;background:#faf6e6;color:var(--ref-blue);font:720 .76rem/1.3 system-ui,sans-serif;padding:6px 9px;cursor:pointer}
      .actions button:first-child{background:var(--ref-blue);color:#fffdf5;border-color:#33536e}
      .actions button[aria-disabled=true]{opacity:.55;cursor:default}
      :is(button,select):focus-visible{outline:2px solid var(--ref-rust);outline-offset:2px}
      .intent{font-size:.82rem;line-height:1.5;color:#51616b;margin:8px 0 2px;overflow-wrap:anywhere}
      output{display:block;min-height:1.25em;color:var(--ref-blue);font-size:.81rem;font-weight:680;line-height:1.42;margin:3px 0 10px}
      .archive{padding:9px 10px;background:var(--ref-paper);border:1px solid #c9cbbb}
      .archive h2{font-size:1.15rem;margin:0 0 6px}.archive ul{padding:0;margin:0;list-style:none}
      .archive li{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:6px;align-items:start;padding:5px 0;border-top:1px solid #dbdccc;color:#41536a;font-size:.75rem;line-height:1.42;overflow-wrap:anywhere}
      .archive li span:nth-child(2){color:var(--ref-rust);font-weight:750}
      .receipt{color:#59646c;font-size:.77rem;margin:0}
      [hidden]{display:none!important}
      @media(max-width:600px){
       .grid{grid-template-columns:minmax(0,1fr);gap:2px}.entry{padding:8px 10px}
       .bridge{min-height:29px}.gutter{height:25px;width:34px;transform:rotate(90deg)}
       .bridge span.note{inset:auto 0 auto calc(50% + 24px);text-align:left}
      }
      @media(forced-colors:active){
       :is(button,select):focus-visible{outline:2px solid Highlight}
       .gutter i,.trace{border-color:LinkText}.bridge[data-preview] .trace{border-color:ButtonText}
      }
     </style>
     <div class="ledger">
      <div class="grid">
       <section class="entry" data-kind="source" aria-label="Source docket" part="source">
        <p class="code">01 / SOURCE DOCKET</p>
        <label>Source record <select></select></label><h2></h2><p class="subtitle"></p>
       </section>
       <div class="bridge" data-state="unlinked" aria-hidden="true" part="connection">
        <div class="gutter"><span class="trace"></span><i class="start"></i><i class="end"></i></div><span class="note">Unlinked</span>
       </div>
       <section class="entry" data-kind="target" aria-label="Reference card" part="target">
        <p class="code">02 / REFERENCE CARD</p>
        <label>Reference target <select></select></label><h2></h2><p class="subtitle"></p>
       </section>
      </div>
      <div class="actions">
       <button class="link" type="button" aria-disabled="true">Link selected reference</button>
       <button class="unlink" type="button" aria-disabled="true">Unlink reference</button>
       <button class="undo" type="button" aria-disabled="true">Undo last link</button>
      </div>
      <p class="intent"></p><output role="status" aria-live="polite" aria-atomic="true"></output>
      <section class="archive" aria-label="Current links" part="links">
       <h2>Current links</h2><ul></ul><p class="receipt">No links recorded.</p>
      </section>
     </div>`;
    this.#sourcePicker=root.querySelector('[data-kind=source] select');this.#targetPicker=root.querySelector('[data-kind=target] select');
    this.#bridge=root.querySelector('.bridge');this.#trace=root.querySelector('.trace');this.#status=root.querySelector('output');this.#receipt=root.querySelector('.receipt');
    this.#linkButton=root.querySelector('.link');this.#unlinkButton=root.querySelector('.unlink');this.#undoButton=root.querySelector('.undo');
    this.#sourcePicker.addEventListener('change',()=>{this.selectedSourceId=this.#sourcePicker.value;});
    this.#targetPicker.addEventListener('change',()=>{this.selectedTargetId=this.#targetPicker.value||null;});
    this.#linkButton.addEventListener('click',e=>{
      if(this.#linkButton.getAttribute('aria-disabled')!=='true')this.#edit(this.#source,this.#target,'link',origin(e));
    });
    this.#unlinkButton.addEventListener('click',e=>{
      if(this.#unlinkButton.getAttribute('aria-disabled')!=='true')this.#edit(this.#source,null,'unlink',origin(e));
    });
    this.#undoButton.addEventListener('click',e=>this.#reverse(origin(e)));
    this.#motion=matchMedia('(prefers-reduced-motion: reduce)');
    this.#syncPickers();this.#render();this.#status.textContent='Reference ledger ready.';
  }
  connectedCallback(){
    this.#events=new AbortController();
    this.#motion.addEventListener('change',()=>{if(this.#motion.matches)this.#animation?.cancel();},{signal:this.#events.signal});
  }
  disconnectedCallback(){this.#events?.abort();this.#animation?.cancel();}
  get sources(){return this.#sources.map(r=>({...r}));}
  set sources(value){this.#sources=normalizeReferenceRecords(value);this.#reload();}
  get targets(){return this.#targets.map(r=>({...r}));}
  set targets(value){this.#targets=normalizeReferenceRecords(value);this.#reload();}
  get links(){return this.#sources.flatMap(s=>this.#links.has(s.id)?[{sourceId:s.id,targetId:this.#links.get(s.id)}]:[]);}
  set links(value){
    this.#links=new Map(normalizeReferenceLinks(value,this.#sources,this.#targets).map(r=>[r.sourceId,r.targetId]));
    this.#target=this.#links.get(this.#source)??null;this.#history=[];this.#animation?.cancel();this.#render();
  }
  get selectedSourceId(){return this.#source;}
  set selectedSourceId(value){
    if(!this.#sources.some(r=>r.id===value)||this.#source===value)return;
    this.#source=value;this.#target=this.#links.get(value)??null;
    this.#animation?.cancel();this.#render();
  }
  get selectedTargetId(){return this.#target;}
  set selectedTargetId(value){
    if(value!==null&&!this.#targets.some(r=>r.id===value))return;
    this.#target=value;this.#animation?.cancel();this.#render();
  }
  get value(){return {sources:this.sources,targets:this.targets,links:this.links,selectedSourceId:this.#source,selectedTargetId:this.#target,canUndo:this.#history.length>0};}
  link(sourceId,targetId){return this.#edit(sourceId,targetId,'link');}
  unlink(sourceId){return this.#edit(sourceId,null,'unlink');}
  undo(){return this.#reverse();}
  #bySource(id){return this.#sources.find(x=>x.id===id);}
  #byTarget(id){return this.#targets.find(x=>x.id===id);}
  #reload(){
    const oldSource=this.#source;
    const old=this.#sources.flatMap(s=>this.#links.has(s.id)?[{sourceId:s.id,targetId:this.#links.get(s.id)}]:[]);
    this.#links=new Map(normalizeReferenceLinks(old,this.#sources,this.#targets).map(r=>[r.sourceId,r.targetId]));
    if(!this.#bySource(this.#source))this.#source=this.#sources[0]?.id??null;
    if(oldSource!==this.#source||!this.#byTarget(this.#target))this.#target=this.#links.get(this.#source)??null;
    this.#history=[];this.#animation?.cancel();this.#syncPickers();this.#render();
  }
  #syncPickers(){
    for(const [picker,records,empty] of [[this.#sourcePicker,this.#sources,'No source records'],[this.#targetPicker,this.#targets,'Choose a reference']]){
      const options=records.map(r=>{const option=tag('option',r.title);option.value=r.id;return option;});
      if(!records.length||picker===this.#targetPicker){const n=tag('option',empty);n.value='';options.unshift(n);}
      picker.disabled=!records.length;picker.replaceChildren(...options);
    }
  }
  #render(effect=false){
    const source=this.#bySource(this.#source), target=this.#byTarget(this.#target), current=this.#links.get(source?.id)??null;
    this.#sourcePicker.value=source?.id??'';this.#targetPicker.value=target?.id??'';
    for(const [kind,record,fallback] of [['source',source,'No source record'],['target',target,'No reference selected']]){
      const el=this.#root.querySelector(`[data-kind="${kind}"]`);
      el.querySelector('h2').textContent=record?.title||fallback;
      const subtitle=el.querySelector('.subtitle');subtitle.textContent=record?.subtitle||'';subtitle.hidden=!record?.subtitle;
    }
    const preview=Boolean(source&&target&&target.id!==current);
    const state=preview?'preview':current?effect?'applied':'current':'unlinked';
    this.#bridge.dataset.state=state;this.#bridge.toggleAttribute('data-preview',preview);
    this.#bridge.querySelector('.note').textContent=preview?'Preview':current?'Linked':'Unlinked';
    this.#linkButton.setAttribute('aria-disabled',String(!preview));
    this.#unlinkButton.setAttribute('aria-disabled',String(!current));
    this.#undoButton.setAttribute('aria-disabled',String(!this.#history.length));
    const intent=this.#root.querySelector('.intent');
    const currentName=this.#byTarget(current)?.title??'';
    intent.textContent=!source?'Choose a source to start a ledger entry.':preview?
      (current?`Preview: ${target.title} would replace ${currentName}. Confirm to update the link.`:`Preview: ${source.title} to ${target.title}. Confirm to add the link.`):
      current?`Current reference: ${currentName}.`:'No reference is linked to the selected source.';
    const rows=this.links.map(({sourceId,targetId})=>{
      const li=tag('li'), arrow=tag('span','→');arrow.setAttribute('aria-label','references');
      li.append(tag('span',this.#bySource(sourceId).title),arrow,tag('span',this.#byTarget(targetId).title));return li;
    });
    this.#root.querySelector('.archive ul').replaceChildren(...rows);
    this.#receipt.hidden=rows.length>0;
  }
  #edit(sourceId,targetId,action,input){
    if(!this.#bySource(sourceId)||(action==='link'&&!this.#byTarget(targetId)))return false;
    const previousTargetId=this.#links.get(sourceId)??null;
    if(previousTargetId===targetId)return false;
    this.#history.push({sourceId,previousTargetId});if(this.#history.length>20)this.#history.shift();
    this.#updateMap(sourceId,targetId);
    if(input||this.#source===sourceId){this.#source=sourceId;this.#target=targetId;}
    this.#render(Boolean(input));this.#commit(action,sourceId,targetId,previousTargetId,input);
    return true;
  }
  #reverse(input){
    const prior=this.#history.pop();if(!prior)return false;
    const {sourceId,previousTargetId:targetId}=prior;
    const previousTargetId=this.#links.get(sourceId)??null;
    this.#updateMap(sourceId,targetId);this.#source=sourceId;this.#target=targetId;
    this.#render(Boolean(input));this.#commit('undo',sourceId,targetId,previousTargetId,input);
    return true;
  }
  #updateMap(sourceId,targetId){
    if(targetId===null)this.#links.delete(sourceId);else this.#links.set(sourceId,targetId);
  }
  #commit(action,sourceId,targetId,previousTargetId,source){
    this.#animation?.cancel();
    if(!source)return;
    const sourceName=this.#bySource(sourceId).title, reference=this.#byTarget(targetId);
    this.#status.textContent=`${action==='undo'?'Undo. ':''}${reference?`${sourceName} linked to ${reference.title}.`:`${sourceName} is unlinked.`}`;
    if(reference&&!this.#motion.matches){
      this.#animation=this.#trace.animate([{transform:'scaleX(.07)',opacity:.5},{transform:'scaleX(1)',opacity:1}],{duration:220,easing:'cubic-bezier(.2,.72,.29,1)'});
    }
    this.dispatchEvent(new CustomEvent('referenceledgerchange',{bubbles:true,composed:true,detail:{...this.value,action,sourceId,targetId,previousTargetId,source}}));
  }
}
if(globalThis.customElements&&!customElements.get('iw-reference-ledger'))customElements.define('iw-reference-ledger',ReferenceLedger);
