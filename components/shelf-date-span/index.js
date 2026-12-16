const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const plain=(value,max=90)=>typeof value==='string'?value.trim().slice(0,max):'';
const origin=e=>e.detail===0?'keyboard':e.pointerType==='touch'?'touch':'button';
const create=(name,text='',cls='')=>{const node=document.createElement(name);node.textContent=text;if(cls)node.className=cls;return node;};
const empty=()=>({start:'',end:''});
const same=(a,b)=>a.start===b.start&&a.end===b.end;
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export function normalizeCivilDate(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return '';
  const [year,month,day]=value.split('-').map(Number);
  if(year<1||month<1||month>12||day<1)return '';
  const leap=year%4===0&&(year%100!==0||year%400===0);
  const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
  return day<=days[month-1]?value:'';
}

export function civilDateToDay(value){
  const iso=normalizeCivilDate(value);if(!iso)return null;
  const [year,month,day]=iso.split('-').map(Number), y=year-(month<=2?1:0);
  const era=Math.floor(y/400), yoe=y-era*400, mp=month+(month>2?-3:9);
  const doy=Math.floor((153*mp+2)/5)+day-1;
  return era*146097+yoe*365+Math.floor(yoe/4)-Math.floor(yoe/100)+doy-719468;
}
export function civilDayToDate(value){
  if(!Number.isInteger(value)||value<-719162||value>2932896)return '';
  const z=value+719468, era=Math.floor(z/146097), doe=z-era*146097;
  const yoe=Math.floor((doe-Math.floor(doe/1460)+Math.floor(doe/36524)-Math.floor(doe/146096))/365);
  const year=yoe+era*400,doy=doe-(365*yoe+Math.floor(yoe/4)-Math.floor(yoe/100));
  const mp=Math.floor((5*doy+2)/153),day=doy-Math.floor((153*mp+2)/5)+1,month=mp+(mp<10?3:-9);
  return `${String(year+(month<=2?1:0)).padStart(4,'0')}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
}
export function normalizeShelfRecords(value){
  const out=[],seen=new Set();
  if(!Array.isArray(value))return out;
  for(const r of value){
    const id=plain(r?.id,80),title=plain(r?.title,94),date=normalizeCivilDate(r?.date);
    if(!id||!title||!date||seen.has(id))continue;
    seen.add(id);out.push({id,title,date});
    if(out.length===64)break;
  }
  return out;
}
export function normalizeShelfRange(value){
  const start=normalizeCivilDate(value?.start),end=normalizeCivilDate(value?.end);
  return start&&end&&start<=end?{start,end}:null;
}
export function filterShelfRecords(value,range){
  const normalized=normalizeShelfRange(range);
  return normalized?normalizeShelfRecords(value).filter(record=>record.date>=normalized.start&&record.date<=normalized.end):[];
}
const readable=iso=>iso?`${iso.slice(8,10).replace(/^0/,'')} ${months[Number(iso.slice(5,7))-1]} ${iso.slice(0,4)}`:'—';
const Base=globalThis.HTMLElement??class {};

export class ShelfDateSpan extends Base {
  #records=[];#range=empty();#draft=empty();#domain=empty();#start;#end;#rail;#track;#window;#error;#count;#results;#current;#status;#apply;#reset;#root;#gesture;#events;#motion;#animation;#resultKey=null;
  constructor(){
    super();const root=this.attachShadow({mode:'open'});this.#root=root;
    root.innerHTML=`
     <style>
      :host{display:block;color:#2b3749;--span-paper:#fbf5e2;--span-board:#eef2ec;--span-rule:#bbc5bc;--span-blue:#365d86;--span-ink:#2b3749}
      *{box-sizing:border-box}.desk{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(16rem,.88fr);gap:11px;align-items:stretch}
      .window-panel,.result-panel{min-width:0;border:1px solid var(--span-rule);border-radius:4px;padding:clamp(11px,2.3vw,20px)}
      .window-panel{background:var(--span-paper);box-shadow:inset 4px 0 #e6d5ad}.result-panel{background:var(--span-board);box-shadow:inset 0 -3px #d8e1db}
      .code{color:var(--span-blue);font:750 .64rem/1.38 ui-monospace,monospace;letter-spacing:.09em;text-transform:uppercase;margin:0 0 7px}
      h2{font:italic 1.77rem/1 Georgia,serif;letter-spacing:-.045em;margin:0 0 7px}.help,.current,.empty{font-size:.81rem;line-height:1.5;color:#50606c;margin:0 0 9px}
      .dates{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:9px 0}
      .dates label{min-width:0;color:#465b76;font-size:.75rem;font-weight:720}
      input[type=date]{display:block;width:100%;min-width:0;min-height:44px;margin-top:3px;padding:4px 5px;color:var(--span-ink);background:#fffaf0;border:1px solid #abb7b6;border-radius:3px;font:inherit}
      .rail{min-width:0;padding:7px 10px 4px;border:1px solid #aebdc3;border-radius:3px;background:#eceee4;touch-action:pan-y;cursor:crosshair;user-select:none}
      .rail[data-brushing]{outline:1px solid var(--span-blue);outline-offset:1px}
      .track{position:relative;height:26px;margin:3px 1px 4px;background:repeating-linear-gradient(90deg,#8ba4b080 0,#8ba4b080 1px,transparent 1px,transparent calc(100% / 16));border-bottom:1px solid #a7b7bb}
      .track::before{content:'';position:absolute;inset:8px 0 auto;border-top:1px solid #819aa7}
      .brush{position:absolute;inset:4px auto 3px 0;width:100%;min-width:2px;background:#b1c9dbb8;border-inline:2px solid var(--span-blue);pointer-events:none;box-shadow:0 1px #6e94aa6b}
      .brush[data-pending]{box-shadow:inset 0 -2px var(--span-blue);background:#a3bfd4cc}
      .scale{display:flex;gap:5px;justify-content:space-between;color:#4f6574;font:650 .62rem/1.25 ui-monospace,monospace}
      .scale span:last-child{text-align:right}
      .error{color:#8d392b;font-weight:740;font-size:.76rem;line-height:1.4;min-height:1.2em;margin:5px 0 0}
      .actions{display:flex;gap:5px;flex-wrap:wrap;margin:7px 0 0}.actions button{min-height:44px;padding:6px 8px;border:1px solid #a6b1ae;background:#fcf7e8;border-radius:2px;color:var(--span-blue);font:730 .76rem/1.35 system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
      .actions .apply{background:var(--span-blue);color:#fffdf1;border-color:#345471}.actions button[aria-disabled=true]{opacity:.55;cursor:default}
      .count{display:block;color:var(--span-blue);font-weight:750;font-size:.89rem;margin:2px 0 7px}
      .results{margin:0 0 9px;list-style:none;padding:0;border-top:1px solid #c8d3d0}
      .results li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:start;padding:5px 0;border-bottom:1px solid #d6dfd9;color:var(--span-ink);font-size:.78rem;line-height:1.4;overflow-wrap:anywhere}
      .results time{font:650 .66rem/1.45 ui-monospace,monospace;color:#365b76;white-space:nowrap}
      .current{border-top:1px solid #c9d5d0;padding-top:7px;margin-top:8px;overflow-wrap:anywhere}
      .receipt{display:block;font-size:.8rem;line-height:1.4;color:var(--span-blue);min-height:1.25em;font-weight:650}
      [hidden]{display:none!important}:is(input,button,[tabindex]):focus-visible{outline:2px solid var(--span-blue);outline-offset:2px}
      @media(max-width:660px){.desk{grid-template-columns:minmax(0,1fr)}}
      @media(forced-colors:active){.brush,:is(input,button,[tabindex]):focus-visible{outline:2px solid Highlight}}
     </style>
     <div class="desk">
      <section class="window-panel" aria-label="Date window controls" part="controls">
       <p class="code">Archive calendar / inclusive days</p><h2>Brush a date window.</h2>
       <p class="help" id="brush-help">Drag across the ruler, or use the date fields. Release to keep a draft; Apply confirms. On the ruler, arrows move the end, Shift moves the start, and Escape cancels a drag.</p>
       <div class="dates"><label>Start date <input type="date" class="start" min="0001-01-01" max="9999-12-31" aria-describedby="range-error" required></label><label>End date <input type="date" class="end" min="0001-01-01" max="9999-12-31" aria-describedby="range-error" required></label></div>
       <div class="rail" role="group" tabindex="0" aria-label="Brush date window" aria-describedby="brush-help" part="ruler">
        <div class="track" aria-hidden="true"><div class="brush"></div></div><div class="scale" aria-hidden="true"><span>—</span><span>—</span><span>—</span></div>
       </div>
       <p class="error" id="range-error"></p>
       <div class="actions"><button class="apply" type="button" aria-disabled="true">Apply date span</button><button class="reset" type="button" aria-disabled="true">Reset date span</button></div>
      </section>
      <section class="result-panel" aria-label="Date window preview" part="preview">
       <p class="code">Record preview / read only</p><h2>In this span.</h2>
       <output class="count" aria-label="Preview count" aria-live="off"></output>
       <ul class="results"></ul><p class="empty"></p>
       <p class="current"></p><output class="receipt" aria-label="Date span status" role="status" aria-live="polite" aria-atomic="true"></output>
      </section>
     </div>`;
    this.#start=root.querySelector('.start');this.#end=root.querySelector('.end');this.#rail=root.querySelector('.rail');this.#track=root.querySelector('.track');this.#window=root.querySelector('.brush');
    this.#error=root.querySelector('.error');this.#count=root.querySelector('.count');this.#results=root.querySelector('.results');this.#current=root.querySelector('.current');this.#status=root.querySelector('.receipt');
    this.#apply=root.querySelector('.apply');this.#reset=root.querySelector('.reset');this.#motion=matchMedia('(prefers-reduced-motion: reduce)');
    for(const field of [this.#start,this.#end])field.addEventListener('input',()=>{
      if(this.#gesture)this.#finish(false);
      this.#draft={start:this.#start.value,end:this.#end.value};this.#render();
    });
    this.#apply.addEventListener('click',e=>{
      if(this.#gesture)return;
      const next=normalizeShelfRange(this.#draft);
      if(this.#records.length&&next&&!same(next,this.#range))this.#commit(next,'apply',origin(e));
    });
    this.#reset.addEventListener('click',e=>{
      if(this.#gesture)this.#finish(false);
      if(same(this.#range,this.#domain)){
        if(!same(this.#draft,this.#domain)){this.#draft={...this.#domain};this.#render();this.#status.textContent='Draft reset to the full archive span.';}
        return;
      }
      this.#commit({...this.#domain},'reset',origin(e));
    });
    this.#rail.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&this.#gesture){e.preventDefault();e.stopPropagation();this.#finish(false);return;}
      if(!this.#records.length||this.#gesture||!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
      e.preventDefault();
      if(e.key==='Home')this.#draft={...this.#domain};
      else {
        const key=e.shiftKey?'start':'end', base=civilDateToDay(this.#draft[key]||this.#domain[key]);
        const day=clamp(base+(e.key==='ArrowLeft'?-1:1),-719162,2932896);
        this.#draft={...this.#draft,[key]:civilDayToDate(day)};
      }
      this.#render();
    });
    this.#rail.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||this.#gesture||!this.#records.length)return;
      const box=this.#track.getBoundingClientRect();if(!box.width)return;
      const min=civilDateToDay(this.#domain.start),max=civilDateToDay(this.#domain.end);
      this.#rail.setPointerCapture(e.pointerId);if(e.pointerType!=='touch')this.#rail.focus({preventScroll:true});
      this.#gesture={id:e.pointerId,old:{...this.#draft},x:e.clientX,y:e.clientY,left:box.left,width:box.width,min,max,axis:null,touch:e.pointerType==='touch'};
      if(e.pointerType!=='touch')this.#brush(e.clientX);
    });
    this.#rail.addEventListener('pointermove',e=>{
      const g=this.#gesture;if(g?.id!==e.pointerId)return;
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(!g.axis&&Math.hypot(dx,dy)>7)g.axis=Math.abs(dx)>Math.abs(dy)*1.14?'horizontal':'vertical';
      if(g.axis==='vertical'){
        if(!same(this.#draft,g.old)){this.#draft={...g.old};this.#rail.removeAttribute('data-brushing');this.#render();}
        return;
      }
      if(g.axis==='horizontal'||!g.touch)this.#brush(e.clientX);
    });
    this.#rail.addEventListener('pointerup',e=>{
      const g=this.#gesture;if(g?.id!==e.pointerId)return;
      if(g.axis!=='vertical')this.#brush(e.clientX);
      this.#finish(g.axis!=='vertical');
    });
    for(const name of ['pointercancel','lostpointercapture'])this.#rail.addEventListener(name,e=>{
      if(this.#gesture?.id===e.pointerId)this.#finish(false);
    });
    this.#render();
  }
  connectedCallback(){
    this.#events=new AbortController();
    window.addEventListener('resize',()=>{if(this.#gesture)this.#finish(false);},{passive:true,signal:this.#events.signal});
    this.#motion.addEventListener('change',()=>{if(this.#motion.matches)this.#animation?.cancel();},{signal:this.#events.signal});
  }
  disconnectedCallback(){this.#finish(false);this.#events?.abort();this.#animation?.cancel();}
  get records(){return this.#records.map(r=>({...r}));}
  set records(value){
    this.#finish(false);this.#records=normalizeShelfRecords(value);this.#resultKey=null;
    const dates=this.#records.map(r=>r.date).sort();
    this.#domain={start:dates[0]??'',end:dates.at(-1)??''};
    this.#range={...this.#domain};this.#draft={...this.#domain};this.#render();
  }
  get range(){return {...this.#range};}
  set range(value){
    const next=normalizeShelfRange(value);
    if(!next||!this.#records.length)return;
    this.#finish(false);this.#range=next;this.#draft={...next};this.#render();
  }
  get draftRange(){return {...this.#draft};}
  get value(){return {records:this.records,range:this.range,results:filterShelfRecords(this.#records,this.#range)};}
  #brush(x){
    const g=this.#gesture;if(!g)return;
    const toDay=at=>g.min+Math.round(clamp((at-g.left)/g.width,0,1)*(g.max-g.min));
    const a=toDay(g.x),b=toDay(x), next={start:civilDayToDate(Math.min(a,b)),end:civilDayToDate(Math.max(a,b))};
    this.#rail.setAttribute('data-brushing','');
    if(!same(next,this.#draft)){this.#draft=next;this.#render();}
  }
  #finish(preserve){
    const g=this.#gesture;if(!g)return;
    this.#gesture=undefined;this.#rail.removeAttribute('data-brushing');
    if(this.#rail.hasPointerCapture(g.id))this.#rail.releasePointerCapture(g.id);
    if(!preserve)this.#draft={...g.old};
    this.#render();
  }
  #commit(next,action,source){
    this.#range={...next};this.#draft={...next};this.#render();
    this.#animation?.cancel();
    if(!this.#motion.matches)this.#animation=this.#window.animate([{opacity:.45},{opacity:1}],{duration:155,easing:'ease-out'});
    const value=this.value, hits=value.results.length;
    this.#status.textContent=`${action==='reset'?'Full span restored':'Date span applied'}. ${hits} ${hits===1?'record':'records'} in the committed window.`;
    for(const list of [value.records,value.results]){list.forEach(Object.freeze);Object.freeze(list);}
    Object.freeze(value.range);
    this.dispatchEvent(new CustomEvent('shelfdatespanchange',{bubbles:true,composed:true,detail:Object.freeze({...value,action,source})}));
  }
  #render(){
    if(this.#start.value!==this.#draft.start)this.#start.value=this.#draft.start;
    if(this.#end.value!==this.#draft.end)this.#end.value=this.#draft.end;
    const have=Boolean(this.#records.length), draft=normalizeShelfRange(this.#draft), pending=!same(this.#draft,this.#range);
    this.#start.disabled=this.#end.disabled=!have;
    this.#rail.setAttribute('aria-disabled',String(!have));
    const message=have&&!draft?
      (!normalizeCivilDate(this.#draft.start)||!normalizeCivilDate(this.#draft.end)?'Enter valid start and end dates.':'End date must be on or after start date.'):'';
    this.#error.textContent=message;this.#error.hidden=!message;
    for(const field of [this.#start,this.#end])field.setAttribute('aria-invalid',String(Boolean(message)));
    this.#apply.setAttribute('aria-disabled',String(!have||!draft||!pending));
    this.#reset.setAttribute('aria-disabled',String(!have||same(this.#range,this.#domain)&&same(this.#draft,this.#domain)));
    const result=draft?filterShelfRecords(this.#records,draft):[];
    this.#count.textContent=have&&draft?`${result.length} ${result.length===1?'record':'records'} in preview`:have?'No valid span to preview':'No archive records';
    const key=JSON.stringify(result.map(record=>record.id));
    if(key!==this.#resultKey){
      this.#resultKey=key;
      this.#results.replaceChildren(...result.map(record=>{
        const li=create('li'),date=create('time',record.date);date.dateTime=record.date;
        li.append(create('span',record.title),date);return li;
      }));
    }
    const panel=this.#root.querySelector('.empty');
    panel.hidden=result.length>0;panel.textContent=!have?'Add dated records to start.':draft?'No dated records fall in this span.':'Correct the date window to see matching records.';
    this.#current.textContent=have?`Applied: ${readable(this.#range.start)} to ${readable(this.#range.end)}.${pending?' Draft changes are not applied.':''}`:'No date window has been applied.';
    const min=civilDateToDay(this.#domain.start),max=civilDateToDay(this.#domain.end), labels=this.#root.querySelectorAll('.scale span');
    labels[0].textContent=readable(this.#domain.start);labels[1].textContent=have&&max!==min?readable(civilDayToDate(Math.round((min+max)/2))):'';
    labels[2].textContent=max!==min?readable(this.#domain.end):'';
    this.#window.hidden=!have||!draft;
    if(have&&draft){
      const scaled=iso=>min===max ? .5 : clamp((civilDateToDay(iso)-min)/(max-min),0,1);
      const left=scaled(draft.start),right=scaled(draft.end);
      this.#window.style.left=`${left*100}%`;this.#window.style.width=`${(right-left)*100}%`;
      this.#window.toggleAttribute('data-pending',pending);
    }
  }
}
if(globalThis.customElements&&!customElements.get('iw-shelf-date-span'))customElements.define('iw-shelf-date-span',ShelfDateSpan);
