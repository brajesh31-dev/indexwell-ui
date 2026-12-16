export const CITATION_FORMATS=Object.freeze(['research-note','catalog-label','markdown-link']);
const formats=new Set(CITATION_FORMATS);
const captions={'research-note':'Research note','catalog-label':'Catalog label','markdown-link':'Markdown link'};
const str=(value,max=130)=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f\s]+/gu,' ').trim().slice(0,max):'';
const activation=e=>e.detail===0?'keyboard':e.pointerType==='touch'?'touch':'button';

export const normalizeCitationFormat=value=>formats.has(value)?value:'research-note';
export function normalizeCitationUrl(value){
  if(typeof value!=='string'||!/^https?:\/\//i.test(value.trim())||value.length>2048||/[\u0000-\u001f\u007f]/u.test(value))return '';
  try{
    const u=new URL(value.trim());
    return (u.protocol==='https:'||u.protocol==='http:')&&!u.username&&!u.password&&u.href.length<=2048 ? u.href : '';
  }catch{return '';}
}
export function normalizeCitationRecord(value){
  const id=str(value?.id,80),title=str(value?.title,180);
  if(!id||!title)return null;
  const year=typeof value.year==='number'&&Number.isInteger(value.year)?String(value.year):str(value.year,12);
  return {id,title,author:str(value.author,120),year:/^\d{4}$/.test(year)?year:'',
    collection:str(value.collection,120),referenceCode:str(value.referenceCode,75),url:normalizeCitationUrl(value.url)};
}
const sentence=s=>/[.!?]$/u.test(s)?s:s+'.';
const mdText=s=>s.replace(/[\\`*_\[\]{}#~|<>]/g,'\\$&').replace(/^([-+!])(?=\s|\[)/,'\\$1').replace(/^(\d+)([.)])(?=\s)/,'$1\\$2');
const mdUrl=s=>s.replace(/[<>]/g,c=>c==='<'?'%3C':'%3E');

export function formatCitation(record,format='research-note'){
  const r=normalizeCitationRecord(record);
  if(!r)return '';
  const {title,author,year,collection,referenceCode,url}=r;
  const chosen=normalizeCitationFormat(format);
  if(chosen==='catalog-label')return [title,author,year,collection,referenceCode].filter(Boolean).join(' · ');
  if(chosen==='markdown-link'){
    const label=mdText(title), citation=url?`[${label}](<${mdUrl(url)}>)`:label;
    const context=[author,year,collection,referenceCode].filter(Boolean).map(mdText).join(', ');
    return context?`${citation} — ${context}`:citation;
  }
  const preface=author?sentence(author+(year?` (${year})`:'')):'';
  const named=sentence(!author&&year?`${title} (${year})`:title);
  const catalog=[collection,referenceCode].filter(Boolean).join(', ');
  return [preface,named,catalog?sentence(catalog):'',url].filter(Boolean).join(' ');
}

const Base=globalThis.HTMLElement??class {};
const tag=(name,text='')=>{const n=document.createElement(name);n.textContent=text;return n;};

export class CitationSlip extends Base {
  #record=null;#format='research-note';#select;#deck;#field;#copy;#manual;#note;#status;#recordTitle;#metadata;#motion;#events;#animation;#busy=false;
  constructor(){
    super();const root=this.attachShadow({mode:'open'});
    root.innerHTML=`
     <style>
      :host{display:block;color:#2f3550;--citation-lilac:#e6e3ee;--citation-paper:#fdf5e3;--citation-blue:#3b507f;--citation-rust:#965a4b;--citation-rule:#b1aac2;--citation-ink:#2e3549}
      *{box-sizing:border-box}.bench{display:grid;grid-template-columns:minmax(13.5rem,.71fr) minmax(0,1.29fr);gap:12px;align-items:stretch}
      .record,.deck{min-width:0;padding:clamp(11px,2vw,19px);border:1px solid var(--citation-rule);border-radius:4px}
      .record{background:#eff0e8;box-shadow:inset 4px 0 #d3d6cd}.deck{position:relative;isolation:isolate;background:var(--citation-lilac);box-shadow:inset 0 -3px #d4cfe4}
      .deck::before{content:'';position:absolute;inset:5px;z-index:-1;pointer-events:none;border:1px dashed #b9b1c9;border-radius:3px}
      .code{font:750 .64rem/1.4 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.09em;color:var(--citation-blue);margin:0 0 7px}
      h2{margin:0 0 7px;font:italic 1.72rem/1 Georgia,serif;letter-spacing:-.055em;overflow-wrap:anywhere}
      dl{margin:10px 0 0;display:grid;grid-template-columns:auto minmax(0,1fr);gap:5px 7px;border-top:1px solid #bfc6c3;padding-top:9px;font-size:.75rem;line-height:1.45}
      dt{font-weight:720;color:#506477}dd{margin:0;color:#4f5a6a;overflow-wrap:anywhere}
      .header{display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap}.header label{color:#465983;font-weight:750;font-size:.77rem}
      select{display:block;min-height:44px;border:1px solid #a4a3b9;border-radius:2px;background:#f8f3e7;color:var(--citation-ink);font:inherit;padding:5px 7px}
      .slip{position:relative;min-width:0;margin:10px 0 7px;padding:9px 10px 7px;background:var(--citation-paper);border:1px solid #a4a2b4;border-radius:3px;box-shadow:0 5px 9px #40416228}
      .slip::before{content:'';position:absolute;inset:4px auto 4px 4px;width:1px;background:#a79eb5;pointer-events:none}
      .slip label{display:block;color:var(--citation-blue);font:750 .64rem/1.4 ui-monospace,monospace;letter-spacing:.07em;text-transform:uppercase;padding:0 0 5px 3px;border-bottom:1px solid #d7cab4}
      textarea{display:block;width:100%;min-height:90px;max-height:260px;margin:6px 0 0;padding:4px 3px;resize:vertical;border:0;background:none;color:var(--citation-ink);font:1rem/1.51 Georgia,serif;overflow-wrap:anywhere}
      .actions{display:flex;gap:6px;flex-wrap:wrap;margin:7px 0}
      button{min-height:44px;padding:6px 9px;border:1px solid #a8a8be;border-radius:3px;background:#faf3e3;color:var(--citation-blue);font:750 .76rem/1.35 system-ui,sans-serif;cursor:pointer}
      button[aria-disabled=true]{opacity:.55;cursor:default}.copy{background:var(--citation-blue);color:#fff8e8;border-color:#333f62}
      .copy::after{content:'↗';margin-left:5px;color:#d8e0f0}
      :is(button,textarea,select):focus-visible{outline:2px solid var(--citation-rust);outline-offset:2px}
      .fallback{font-size:.78rem;line-height:1.48;color:#684333;background:#f5e4d7;border:1px solid #d3ae98;padding:6px 8px;margin:7px 0}
      .hint{color:#566071;font-size:.78rem;line-height:1.52;margin:5px 0}
      output{display:block;min-height:1.2em;color:#3c517b;font-weight:650;font-size:.8rem;margin-top:5px;line-height:1.42}
      .bibliographic{position:relative;display:block;margin:10px 0 0;height:47px;color:var(--citation-blue);background:#e9ece4;border:1px solid #bec5be}
      .bibliographic svg{display:block;height:100%;width:100%}
      [hidden]{display:none!important}
      @media(max-width:645px){.bench{grid-template-columns:minmax(0,1fr)}}
      @media(forced-colors:active){:is(button,textarea,select):focus-visible{outline:2px solid Highlight}}
     </style>
     <div class="bench">
      <section class="record" aria-label="Citation record" part="record">
       <p class="code">Bibliographic source / file record</p><h2></h2>
       <dl></dl>
       <span class="bibliographic" aria-hidden="true"><svg viewBox="0 0 140 40" fill="none"><path d="M14 10h108m-108 6h87m-87 6h101m-101 6h78" stroke="currentColor" opacity=".56"/><path d="M103 27h23v8h-23z" stroke="currentColor"/><path d="M107 31h15" stroke="currentColor"/></svg></span>
      </section>
      <section class="deck" aria-label="Citation slip" part="slip">
       <div class="header"><div><p class="code">Bibliographic station</p><h2>Prepare a citation.</h2></div>
        <label>Citation format <select><option value="research-note">Research note</option><option value="catalog-label">Catalog label</option><option value="markdown-link">Markdown link</option></select></label>
       </div>
       <div class="slip">
        <label for="citation-text">Citation text</label>
        <textarea id="citation-text" rows="4" readonly spellcheck="false"></textarea>
       </div>
       <div class="actions"><button class="copy" type="button" aria-label="Copy citation" aria-disabled="true">Copy citation</button><button class="select" type="button" aria-disabled="true">Select citation</button></div>
       <p class="fallback" data-fallback hidden>Clipboard unavailable. Choose Select citation, then use your device’s Copy command. Nothing was copied automatically.</p>
       <p class="hint">Simple reading formats, not formal citation styles. Nothing is copied until you ask.</p>
       <output role="status" aria-live="polite" aria-atomic="true"></output>
      </section>
     </div>`;
    this.#recordTitle=root.querySelector('.record h2');this.#metadata=root.querySelector('dl');this.#select=root.querySelector('select');
    this.#deck=root.querySelector('.slip');this.#field=root.querySelector('textarea');this.#copy=root.querySelector('.copy');this.#manual=root.querySelector('.select');
    this.#note=root.querySelector('.fallback');this.#status=root.querySelector('output');this.#motion=matchMedia('(prefers-reduced-motion: reduce)');
    this.#select.addEventListener('change',()=>{
      const next=normalizeCitationFormat(this.#select.value);if(next===this.#format)return;
      this.#format=next;this.#render();this.#settle();this.#status.textContent=`${captions[this.#format]} ready to copy.`;
      this.#emit('citationslipformatchange',this.value,{source:'form'});
    });
    this.#copy.addEventListener('click',e=>void this.#copyText(activation(e)));
    this.#manual.addEventListener('click',()=>this.#selectText());
    this.#render();
  }
  connectedCallback(){
    this.#events=new AbortController();
    this.#motion.addEventListener('change',()=>{if(this.#motion.matches)this.#animation?.cancel();},{signal:this.#events.signal});
    if(!navigator.clipboard?.writeText)this.#note.hidden=false;
  }
  disconnectedCallback(){this.#events?.abort();this.#animation?.cancel();}
  get record(){return this.#record?{...this.#record}:null;}
  set record(value){this.#record=normalizeCitationRecord(value);this.#render();}
  get format(){return this.#format;}
  set format(value){this.#format=normalizeCitationFormat(value);this.#render();}
  get value(){return {record:this.record,format:this.#format,text:formatCitation(this.#record,this.#format)};}
  #render(){
    const r=this.#record;
    this.#recordTitle.textContent=r?.title||'No record selected';
    const rows=[];
    if(r)for(const [label,value] of [['Author',r.author],['Year',r.year],['Collection',r.collection],['Ref. code',r.referenceCode]])if(value)rows.push(tag('dt',label),tag('dd',value));
    this.#metadata.replaceChildren(...rows);this.#metadata.hidden=!rows.length;
    this.#select.value=this.#format;this.#field.value=this.value.text;this.#field.placeholder=r?'':'Select a source record to format a citation.';
    this.#copy.setAttribute('aria-disabled',String(!this.#field.value||this.#busy));this.#manual.setAttribute('aria-disabled',String(!this.#field.value));
  }
  #settle(){
    if(this.#motion.matches)return;
    this.#animation?.cancel();
    this.#animation=this.#deck.animate([
      {transform:'translate3d(0,-7px,0) rotate(-.4deg)',opacity:.82},
      {transform:'translate3d(0,2px,0)',opacity:1,offset:.78},
      {transform:'none',opacity:1}
    ],{duration:200,easing:'cubic-bezier(.23,.71,.32,1)'});
  }
  #selectText(){
    if(!this.#field.value)return;
    this.#field.focus({preventScroll:true});this.#field.select();
    this.#field.setSelectionRange(0,this.#field.value.length);
    this.#status.textContent='Citation selected. Use your device’s Copy command.';
  }
  async #copyText(source){
    if(this.#busy)return;
    const value=this.value;if(!value.text)return;
    if(!navigator.clipboard?.writeText){this.#note.hidden=false;this.#selectText();return;}
    this.#busy=true;this.#copy.setAttribute('aria-disabled','true');
    try{
      await navigator.clipboard.writeText(value.text);
      this.#note.hidden=true;
      this.#status.textContent=`${captions[value.format]} copied for ${value.record.title}.`;
      this.#emit('citationslipcopy',value,{source,method:'clipboard'});
    }catch{
      this.#note.hidden=false;
      this.#selectText();
    }finally{
      this.#busy=false;this.#copy.setAttribute('aria-disabled',String(!this.#field.value));
    }
  }
  #emit(event,value,extra){
    const record=value.record&&Object.freeze(value.record);
    this.dispatchEvent(new CustomEvent(event,{bubbles:true,composed:true,detail:Object.freeze({...value,record,...extra})}));
  }
}
if(globalThis.customElements&&!customElements.get('iw-citation-slip'))customElements.define('iw-citation-slip',CitationSlip);
