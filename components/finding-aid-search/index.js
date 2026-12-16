const bounded = (v, n) => typeof v === 'string' ? v.trim().slice(0,n) : '';
const fold = value => value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const words = value => fold(value).split(' ').filter(Boolean);

export function normalizeFindingAidRecords(records) {
  const ids = new Set();
  return (Array.isArray(records) ? records.slice(0,128) : []).flatMap(item => {
    const id=bounded(item?.id,96), title=bounded(item?.title,160), type=bounded(item?.type,64);
    if (!id || !title || !type || ids.has(id)) return [];
    ids.add(id);
    return [{id,title,type,summary:bounded(item.summary,400),reference:bounded(item.reference,96)}];
  });
}

export function searchFindingAid(records,query='',facet='') {
  const queryText=fold(bounded(query,160));
  const tokens=[...new Set(words(queryText))];
  const exactFacet=bounded(facet,64);
  return normalizeFindingAidRecords(records).flatMap((item,index) => {
    if (exactFacet && item.type !== exactFacet) return [];
    const title=fold(item.title);
    const titleWords=words(title);
    const metadata=words(`${item.type} ${item.summary} ${item.reference}`);
    const has=(source,token)=>source.some(word=>word.startsWith(token));
    if (!tokens.every(token=>has(titleWords,token)||has(metadata,token))) return [];
    const rank=!tokens.length ? 0 : title===queryText ? 0 : title.startsWith(queryText) ? 1 :
      tokens.every(token=>has(titleWords,token)) ? 2 : tokens.some(token=>has(titleWords,token)) ? 3 : 4;
    return [{item,index,rank}];
  }).sort((a,b)=>a.rank-b.rank||a.index-b.index).map(entry=>entry.item);
}

const styles=`
:host{display:block;color:#223d3e;font:1rem/1.45 system-ui,sans-serif}
*,*::after{box-sizing:border-box}
section{--line:#b5bcb5;--paper:#fbfaf3;--ink:#214c4a;max-width:100%;padding:clamp(.8rem,3vw,1.5rem);background:#eaece5;border:1px solid var(--line);border-radius:3px}
form{display:grid;grid-template-columns:minmax(0,2fr) minmax(8rem,1fr) auto;gap:.65rem;align-items:end}
label{display:grid;gap:.28rem;font-weight:650;font-size:.88rem}
input,select,button{color:inherit;font:inherit;min-width:0;min-height:44px;border:1px solid #7c8d86;border-radius:3px;padding:.45rem .6rem;background:var(--paper)}
button{cursor:pointer}
button:hover{border-color:var(--ink);background:#f3f5e9}
:focus-visible{outline:2px solid #145957;outline-offset:3px}
output{display:block;font-size:.9rem;margin:.9rem 0 .65rem;letter-spacing:.015em}
ul{list-style:none;padding:0;margin:0;display:grid;gap:.53rem}
li{min-width:0;display:grid;padding:.7rem .8rem .75rem .95rem;background:var(--paper);border:1px solid var(--line);border-left:3px solid #4d7871;box-shadow:0 2px 0 #d8dbd2;overflow-wrap:anywhere}
li button{justify-self:start;padding:.32rem .15rem;min-height:44px;text-align:left;border:0;background:transparent;text-decoration:underline;text-underline-offset:.22em;font:600 1.35rem/1.2 Georgia,serif}
.meta{display:flex;gap:.5rem;align-items:baseline;flex-wrap:wrap;font-size:.78rem;color:#464e46}
.tag{padding:.14rem .45rem;background:#f1dbcb;color:#603e31}
.summary{margin:.25rem 0 0;color:#42514d;font-size:.88rem}
.empty{margin:0;padding:1rem .8rem;border:1px solid var(--line);background:var(--paper)}
[hidden]{display:none!important}
ul[data-settling] li{animation:slip 240ms cubic-bezier(.22,.73,.42,1) both}
ul[data-settling] li:nth-child(2){animation-delay:28ms}
ul[data-settling] li:nth-child(3){animation-delay:52ms}
@keyframes slip{from{transform:translateY(-.3rem);opacity:.65}to{transform:translateY(0);opacity:1}}
@media(max-width:565px){form{grid-template-columns:minmax(0,1fr) auto}label:first-child{grid-column:1/-1}}
@media(prefers-reduced-motion:reduce){ul[data-settling] li{animation:none}}
`;

const Base=globalThis.HTMLElement??class {};
export class FindingAidSearch extends Base {
  #records=[];#query='';#facet='';#list;#empty;#status;#search;#type;#lastSignature;#motion;
  constructor(){
    super();
    const root=this.attachShadow({mode:'open'});
    root.innerHTML=`<style>${styles}</style><section aria-label="Finding aid"><form role="search" aria-label="Find archival records"><label>Search the finding aid<input type="search" maxlength="160" autocomplete="off"></label><label>Archive type<select></select></label><button type="button">Clear search</button></form><div role="region" aria-label="Finding aid results"><output aria-live="polite" aria-label="Finding aid status"></output><ul></ul><p class="empty" hidden></p></div></section>`;
    this.#list=root.querySelector('ul');this.#empty=root.querySelector('.empty');this.#status=root.querySelector('output');
    this.#search=root.querySelector('input');this.#type=root.querySelector('select');
    this.#search.addEventListener('input',()=>{
      this.#query=this.#search.value.slice(0,160);
      this.#draw(true);
    });
    this.#type.addEventListener('change',()=>{this.#facet=this.#type.value;this.#draw(true);});
    root.querySelector('form').addEventListener('submit',event=>{event.preventDefault();this.#draw();});
    root.querySelector('form button').addEventListener('click',()=>{
      this.#query='';this.#facet='';this.#search.value='';this.#type.value='';
      this.#draw(true);this.#search.focus();
    });
    this.#list.addEventListener('click',event=>{
      const id=event.target.closest('button[data-record-id]')?.dataset.recordId;
      const record=this.value.results.find(item=>item.id===id);
      if(record) this.dispatchEvent(new CustomEvent('findingaidselect',{bubbles:true,composed:true,
        detail:Object.freeze({id,record:Object.freeze(record),query:this.#query,facet:this.#facet})}));
    });
    this.#syncFacets();this.#draw();
  }
  connectedCallback(){
    for(const key of ['records','query','facet']) if(Object.prototype.hasOwnProperty.call(this,key)){
      const value=this[key];delete this[key];this[key]=value;
    }
  }
  disconnectedCallback(){
    this.#motion?.cancel();
    this.#list.removeAttribute('data-settling');
  }
  get records(){return this.#records.map(record=>({...record}));}
  set records(value){this.#records=normalizeFindingAidRecords(value);this.#syncFacets();this.#draw();}
  get query(){return this.#query;}
  set query(value){this.#query=typeof value==='string'?value.slice(0,160):'';this.#search.value=this.#query;this.#draw();}
  get facet(){return this.#facet;}
  set facet(value){const type=bounded(value,64);this.#facet=this.#records.some(record=>record.type===type)?type:'';this.#type.value=this.#facet;this.#draw();}
  get value(){return {records:this.records,query:this.#query,facet:this.#facet,results:searchFindingAid(this.#records,this.#query,this.#facet)};}
  #syncFacets(){
    const types=[...new Set(this.#records.map(item=>item.type))];
    if(!types.includes(this.#facet)) this.#facet='';
    this.#type.replaceChildren(...['',...types].map(type=>{
      const option=this.ownerDocument.createElement('option');
      option.value=type;option.textContent=type||'All archive types';return option;
    }));
    this.#type.value=this.#facet;
  }
  #draw(animate=false){
    const records=searchFindingAid(this.#records,this.#query,this.#facet);
    const name=records.length===1?'record':'records';
    this.#status.textContent=`${records.length} ${name} found.`;
    this.#empty.textContent=this.#records.length?'No matching records. Try fewer words or another archive type.':'No archive records available.';
    const signature=JSON.stringify(records);
    if(signature===this.#lastSignature) return;
    this.#lastSignature=signature;
    const active=this.shadowRoot.activeElement?.dataset.recordId;
    const make=(tag,cls,text)=>{
      const el=this.ownerDocument.createElement(tag);
      if(cls) el.className=cls;
      if(text!==undefined) el.textContent=text;
      return el;
    };
    const entries=records.map(record=>{
      const li=make('li');
      const button=make('button','',record.title);
      button.type='button';button.dataset.recordId=record.id;
      const meta=make('div','meta');meta.append(make('span','tag',record.type));
      if(record.reference) meta.append(make('span','reference',record.reference));
      li.append(button,meta);
      if(record.summary) li.append(make('p','summary',record.summary));
      return li;
    });
    this.#motion?.cancel();this.#motion=null;this.#list.removeAttribute('data-settling');
    this.#list.replaceChildren(...entries);
    this.#empty.hidden=!!entries.length;this.#list.hidden=!entries.length;
    if(animate&&entries.length&&!this.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof this.#list.animate==='function'){
      const list=this.#list;
      list.setAttribute('data-settling','');
      // Inline timeline is only a cancellation-aware marker for the finite CSS card sequence.
      this.#motion=list.animate([{},{}],{duration:300});
      this.#motion.onfinish=()=>list.removeAttribute('data-settling');
    }
    if(active!==undefined){
      const replacement=entries.find(entry=>entry.querySelector('button').dataset.recordId===active)?.querySelector('button');
      (replacement??this.#search).focus({preventScroll:true});
    }
  }
}
if(globalThis.customElements&&!customElements.get('iw-finding-aid-search'))customElements.define('iw-finding-aid-search',FindingAidSearch);
