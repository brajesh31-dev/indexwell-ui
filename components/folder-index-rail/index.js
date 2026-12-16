const clean=(input,length=110)=>typeof input==='string'?input.trim().slice(0,length):'';
const kinds=new Set(['brief','proof','notes']);

export function normalizeFolderFiles(value){
  if(!Array.isArray(value))return [];
  const seen=new Set(), files=[];
  for(const item of value){
    const id=clean(item?.id,80), title=clean(item?.title,64);
    if(!id||!title||seen.has(id))continue;
    seen.add(id);
    files.push({id,title,subtitle:clean(item.subtitle,88),format:clean(item.format,40),
      revision:clean(item.revision,42),description:clean(item.description,230),
      checks:Array.isArray(item.checks)?item.checks.map(s=>clean(s,95)).filter(Boolean).slice(0,5):[],
      kind:kinds.has(item.kind)?item.kind:'brief'});
    if(files.length===24)break;
  }
  return files;
}

const Base=globalThis.HTMLElement??class {};
const actionSource=e=>e.detail===0?'keyboard':e.pointerType==='touch'?'touch':'button';
const order=n=>String(n).padStart(2,'0');
const sheets={
  brief:`<svg viewBox="0 0 124 62" aria-hidden="true"><path d="M0 15h124M0 25h124M0 35h124M0 45h124M0 55h124M14 0v62M29 0v62M44 0v62M59 0v62M74 0v62M89 0v62M104 0v62" stroke="#abb8c9" stroke-width=".65"/><path d="m29 17 58-1 1 33-59-5zM29 17l59 32m-59-5 58-28" stroke="#465e83" fill="none"/><g fill="#334a75"><circle cx="29" cy="17" r="2.3"/><circle cx="87" cy="16" r="2.3"/><circle cx="88" cy="49" r="2.3"/><circle cx="29" cy="44" r="2.3"/></g></svg>`,
  proof:`<svg viewBox="0 0 124 62" aria-hidden="true"><g fill="none" stroke="#56618d" transform="rotate(-14 52 32)"><ellipse cx="52" cy="32" rx="29" ry="15"/><ellipse cx="52" cy="32" rx="24" ry="12"/><ellipse cx="52" cy="32" rx="19" ry="9"/><ellipse cx="52" cy="32" rx="14" ry="6"/><ellipse cx="52" cy="32" rx="8" ry="3"/></g><path d="M6 32h112M83 4v54" stroke="#a96552" stroke-dasharray="2 3"/><circle cx="83" cy="32" r="2.7" fill="#a24f3d"/></svg>`,
  notes:`<svg viewBox="0 0 124 62" aria-hidden="true"><path d="M22 13h75M22 25h66M22 36h63M22 47h70" stroke="#a89989" stroke-width="1.3"/><path d="m52 33 14-13 6 4" stroke="#a35346" stroke-width="1.3" fill="none"/><g fill="#a35346"><circle cx="14" cy="13" r="1.9"/><circle cx="14" cy="25" r="1.9"/><circle cx="14" cy="36" r="1.9"/><circle cx="14" cy="47" r="1.9"/></g></svg>`
};
function art(kind){const e=document.createElement('span');e.className='drawing';e.dataset.kind=kind;e.innerHTML=sheets[kind];return e;}
const node=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;};

export class FolderIndexRail extends Base {
  static observedAttributes=['open','label'];
  #files=[];#selected=null;#active=0;#root;#stage;#toggle;#label;#rail;#detail;#status;#cards=[];#closeToken=0;
  constructor(){
    super();
    const root=this.attachShadow({mode:'open'});this.#root=root;
    root.innerHTML=`
    <style>
     :host{display:block;color:#2c3045;--index-paper:#fbfbf4;--index-ice:#e6ecee;--index-ink:#2c3045;--index-muted:#596778;--index-indigo:#364b72;--index-rust:#944837;--index-rule:#becbd6;--index-pocket:#c6d4df;--park-y:162px}
     *{box-sizing:border-box}[hidden]{display:none!important}
     .work{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(14.8rem,.95fr);gap:14px;align-items:start}
     .stage,.detail{border:1px solid var(--index-rule);border-radius:5px;min-width:0}
     .stage{position:relative;isolation:isolate;min-height:406px;background-color:var(--index-ice);background-image:radial-gradient(#a2b6c440 .8px,transparent .8px);background-size:19px 19px;overflow:hidden}
     .top,.base{display:flex;justify-content:space-between;align-items:center;gap:6px;color:var(--index-indigo);font:700 .61rem/1.35 ui-monospace,monospace;letter-spacing:.09em;text-transform:uppercase}
     .top{position:absolute;inset:11px 14px auto;padding-bottom:8px;border-bottom:1px solid var(--index-rule)}
     .base{position:absolute;inset:auto 14px 10px;padding-top:7px;border-top:1px dashed var(--index-rule);font-size:.56rem}
     .back{position:absolute;inset:auto 9% 55px;height:160px;filter:drop-shadow(0 9px 12px #30475b38)}
     .back::before,.back::after{content:'';position:absolute;inset:0;clip-path:polygon(0 13%,2.5% 0,33% 0,38% 12%,97% 12%,100% 23%,100% 100%,0 100%);background:#647da1}
     .back::after{inset:7px;background:#aebfce}
     .rail{position:absolute;display:flex;gap:9px;inset:51px 4% 70px;align-items:start;justify-content:center;padding:28px 12px 4px;overflow:hidden;z-index:1;scrollbar-color:#8297aa transparent}
     :host([open]) .rail[data-many]{justify-content:start;overflow-x:auto}
     .card{display:block;position:relative;flex:0 0 min(30%,12.2rem);width:min(30%,12.2rem);min-width:0;min-height:159px;padding:11px 9px 8px;border:1px solid #9aacbf;border-radius:4px;background:var(--index-paper);color:var(--index-ink);text-align:left;font:inherit;cursor:pointer;box-shadow:0 5px 13px #2d3c5222;transform:translateY(var(--park-y)) rotate(var(--parked,0deg));transition:transform .42s cubic-bezier(.24,.7,.32,1),border-color .16s,box-shadow .16s;transition-delay:calc((2 - var(--stagger,0)) * 42ms)}
     .card::before{content:attr(data-tab);position:absolute;top:-18px;left:-1px;display:grid;align-items:center;min-height:18px;padding:2px 6px;background:#dce3ec;border:1px solid #a4b2c3;border-bottom:0;border-radius:3px 3px 0 0;color:var(--index-indigo);font:750 8px/1 ui-monospace,monospace;letter-spacing:.075em}
     .card[data-kind=notes]::before{background:#eaded3;color:#883c2e;border-color:#b7a096}
     .card .meta,.card .serial{font:700 .55rem/1.25 ui-monospace,monospace;letter-spacing:.045em;color:var(--index-indigo)}
     .card .serial{display:block;border-top:1px solid #d6dfe1;padding-top:4px;margin-top:6px}
     .card b{display:block;font:italic 21px/.96 Georgia,serif;letter-spacing:-.055em;margin:5px 0 6px;overflow-wrap:anywhere}
     .card small{display:block;color:var(--index-muted);font-size:.64rem;line-height:1.35;overflow-wrap:anywhere}
     .drawing{display:grid;place-items:center;background:#e7eaf0;color:var(--index-indigo);margin:2px 0 7px;overflow:hidden}
     .drawing[data-kind=proof]{background:#eae7e1}.drawing[data-kind=notes]{background:#efe6d9}.drawing svg{display:block;width:100%;max-height:76px}
     :host(:not([open])) .card{cursor:default}
     :host(:not([open])) .card:nth-child(n+4){visibility:hidden;position:absolute}
     :host([open]) .card{transform:translateY(var(--lift,0px)) rotate(var(--tilt,0deg));transition-delay:calc(var(--stagger,0) * 64ms)}
     :host([open]) .card[aria-pressed=true]{transform:translateY(calc(var(--lift,0px) - 13px)) rotate(var(--tilt,0deg));transition-delay:0ms;border-color:var(--index-rust);box-shadow:0 10px 17px #5e3c332b;z-index:1}
     :host([open]) .card[aria-pressed=true] .meta{color:var(--index-rust)}
     :host([open]) .card:is(:hover,:focus-visible){transition-delay:0ms}
     .pocket{position:absolute;inset:auto 7% 42px;z-index:3;min-height:128px;display:flex;justify-content:space-between;align-items:end;gap:8px;padding:34px 13px 15px;transform-origin:50% 100%;transition:transform .48s cubic-bezier(.25,.83,.28,1);pointer-events:none}
     .pocket::before,.pocket::after{content:'';position:absolute;inset:0;z-index:-1;clip-path:polygon(2% 0,98% 0,100% 8%,97% 93%,94% 100%,6% 100%,3% 93%,0 8%);background:#758dab}
     .pocket::after{inset:3px;background:var(--index-pocket);box-shadow:inset 0 6px #dce6ec,inset 0 -3px #a3b5c8}
     :host([open]) .pocket{transform:perspective(540px) rotateX(-21deg) translateY(18px)}
     .label{overflow:hidden;background:#edf0e6;color:var(--index-ink);border:1px solid #a4b3c1;border-radius:2px;padding:7px 9px;flex:0 1 57%;min-width:0}
     .label small{font:700 .53rem/1.3 ui-monospace,monospace;letter-spacing:.07em;color:var(--index-indigo);display:block}
     .label b{font:italic 21px/.94 Georgia,serif;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
     .toggle{pointer-events:auto;min-width:93px;min-height:44px;padding:7px 8px;border:1px solid #26365b;border-radius:3px;background:var(--index-indigo);color:#fffdf2;font:700 .72rem/1.3 system-ui,sans-serif;cursor:pointer;white-space:nowrap}
     .toggle:hover{background:#2c3e64}.card,.toggle{-webkit-tap-highlight-color:#9448371c}.toggle i{font-style:normal;margin-left:4px}
     .detail{padding:14px;background:var(--index-paper);min-height:406px;overflow-wrap:anywhere}
     .detail>.top-label{margin:0 0 11px;padding-bottom:8px;border-bottom:1px solid #d2dcde;color:var(--index-indigo);font:700 .61rem/1.3 ui-monospace,monospace;letter-spacing:.09em}
     .detail .drawing{min-height:91px}.detail .drawing svg{max-height:83px}
     .detail h2{font:italic 27px/.98 Georgia,serif;letter-spacing:-.04em;margin:12px 0 6px}
     .detail .intro{color:var(--index-muted);font-size:.8rem;line-height:1.5;margin:0 0 9px}
     .detail .spec{font:700 .67rem/1.4 ui-monospace,monospace;letter-spacing:.02em;color:var(--index-rust);margin:0 0 10px}
     .detail ul{margin:8px 0 10px;padding:9px 0 0 18px;border-top:1px solid #d5dfe0;color:var(--index-muted);font-size:.77rem;line-height:1.65}
     .detail li::marker{color:var(--index-rust)}
     .detail select{width:100%;min-height:44px;border:1px solid var(--index-rule);background:var(--index-paper);color:var(--index-ink);font:inherit}
     .jump{display:block;font-size:.74rem;font-weight:700;color:var(--index-muted);margin:9px 0}
     .detail .state{padding:8px;background:#e9eeeb;color:var(--index-indigo);font:700 .62rem/1.4 ui-monospace,monospace;letter-spacing:.05em;text-transform:uppercase;margin:11px 0 0}
     .detail[data-selected] .state{background:#f2e4da;color:var(--index-rust)}
     .empty-art{display:grid;place-items:center;background:#edf1ed;border:1px solid #dce3df;height:91px;color:var(--index-indigo);font:italic 17px Georgia,serif}
     :is(button,select):focus-visible{outline:2px solid var(--index-rust);outline-offset:3px}.toggle:focus-visible{outline-offset:2px}
     .sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
     @media(max-width:680px){
       .work{grid-template-columns:minmax(0,1fr)}:host{--park-y:151px}.stage{min-height:359px}.detail{min-height:auto}
       .top,.base{inset-inline:10px}.rail{inset-inline:1%;padding-inline:7px;gap:6px}
       .card{flex-basis:31%;width:31%;min-height:144px;padding:8px 6px 5px}.card b{font-size:clamp(13px,4.3vw,20px)}.card .meta,.card .serial{font-size:.51rem}.card small{font-size:.57rem}.drawing svg{max-height:63px}
       .pocket{inset-inline:5%;min-height:112px;padding:27px 11px 12px}.label b{font-size:18px}
     }
     @media(prefers-reduced-motion:reduce){.card,.pocket{transition:none!important}}
     @media(forced-colors:active){.pocket,.back,.card::before,.toggle{border:1px solid ButtonText}.card[aria-pressed=true],:is(button,select):focus-visible{outline:2px solid Highlight}}
    </style>
    <div class="work">
     <div class="stage" part="tray">
      <div class="top"><span class="count"></span><span>Archive reference</span></div>
      <div class="back" aria-hidden="true"></div>
      <div class="rail" role="group" aria-label="Folder files" inert aria-hidden="true"></div>
      <div class="pocket" part="pocket">
       <div class="label"><small>Working folder / index</small><b></b></div>
       <button type="button" class="toggle" aria-expanded="false"></button>
      </div>
      <div class="base" aria-hidden="true"><span>Archive tray / 01</span><span class="tray-state"></span></div>
     </div>
     <section class="detail" aria-label="Document detail" part="detail"></section>
    </div>
    <span class="sr" role="status" aria-atomic="true"></span>`;
    this.#stage=root.querySelector('.stage');this.#label=root.querySelector('.label b');this.#rail=root.querySelector('.rail');
    this.#toggle=root.querySelector('.toggle');this.#detail=root.querySelector('.detail');this.#status=root.querySelector('.sr');
    this.#toggle.addEventListener('click',e=>this.#changeOpen(!this.open,actionSource(e)));
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&this.open){e.preventDefault();e.stopPropagation();this.#changeOpen(false,'keyboard');}
    });
    this.#sync();
  }
  disconnectedCallback(){++this.#closeToken;}
  attributeChangedCallback(){if(this.#root)this.#sync();}
  get open(){return this.hasAttribute('open');}
  set open(value){this.toggleAttribute('open',Boolean(value));}
  get files(){return this.#files.map(f=>({...f,checks:[...f.checks]}));}
  set files(value){
    this.#files=normalizeFolderFiles(value);
    if(!this.#files.some(f=>f.id===this.#selected))this.#selected=null;
    this.#active=Math.max(0,this.#files.findIndex(f=>f.id===this.#selected));
    this.#renderCards();this.#sync();
  }
  get selectedId(){return this.#selected;}
  set selectedId(value){
    this.#selected=this.#files.some(f=>f.id===value)?value:null;
    if(this.#selected!==null)this.#active=this.#files.findIndex(f=>f.id===this.#selected);
    this.#sync();
  }
  get value(){return {open:this.open,selectedId:this.#selected,files:this.files};}
  #emit(action,source){
    this.dispatchEvent(new CustomEvent('folderindexchange',{bubbles:true,composed:true,detail:{...this.value,action,source}}));
  }
  #changeOpen(open,source){
    this.open=open;const token=++this.#closeToken;
    if(!open)this.#toggle.focus({preventScroll:true});
    else if(source==='keyboard')requestAnimationFrame(()=>{
      if(token===this.#closeToken&&this.open)this.#cards[this.#active]?.focus({preventScroll:true});
    });
    this.#status.textContent=open?`Folder opened. ${this.#files.length} files.`:'Folder closed.';
    this.#emit(open?'open':'close',source);
  }
  #select(i,source){
    if(!this.open||!this.#files[i])return;
    const id=this.#files[i].id, changed=id!==this.#selected;
    this.#selected=id;this.#active=i;this.#sync();
    if(changed){
      this.#status.textContent=`${this.#files[i].title} selected. Document detail updated.`;
      this.#emit('select',source);
    }
  }
  #renderCards(){
    this.#cards=this.#files.map((file,i)=>{
      const button=node('button','','card');button.type='button';
      button.setAttribute('aria-label',file.title);
      button.dataset.kind=file.kind;
      button.dataset.tab={brief:'BRIEF',proof:'PROOFS',notes:'NOTES'}[file.kind];
      button.style.setProperty('--stagger',String(Math.min(i,2)));
      button.style.setProperty('--parked',`${[-2,0,2][i%3]}deg`);
      button.style.setProperty('--tilt',`${[-5,0,5][i%3]}deg`);
      button.style.setProperty('--lift',`${[12,0,14][i%3]}px`);
      button.append(node('span',`${order(i+1)} / FIELD FILE`,'meta'),node('b',file.title),art(file.kind),node('small',file.subtitle),node('span',file.revision||`FILE ${order(i+1)}`,'serial'));
      button.addEventListener('focus',()=>{if(this.open){this.#active=i;this.#roving();}});
      button.addEventListener('click',e=>this.#select(i,actionSource(e)));
      button.addEventListener('keydown',e=>{
        if(!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End'].includes(e.key))return;
        e.preventDefault();
        const n=this.#cards.length, next=e.key==='Home'?0:e.key==='End'?n-1:(i+(['ArrowRight','ArrowDown'].includes(e.key)?1:n-1))%n;
        this.#cards[next].focus();
      });
      return button;
    });
    this.#rail.replaceChildren(...this.#cards);
  }
  #roving(){
    this.#cards.forEach((card,i)=>{
      card.tabIndex=this.open&&i===this.#active?0:-1;
      card.setAttribute('aria-pressed',String(this.#files[i].id===this.#selected));
    });
  }
  #sync(){
    const open=this.open;
    this.#rail.inert=!open;this.#rail.setAttribute('aria-hidden',String(!open));this.#rail.toggleAttribute('data-many',this.#files.length>3);
    this.#toggle.setAttribute('aria-expanded',String(open));
    this.#toggle.setAttribute('aria-label',open?'Close folder':'Open folder');
    const symbol=node('i',open?'−':'+');symbol.setAttribute('aria-hidden','true');
    this.#toggle.replaceChildren(open?'Close folder':'Open folder',symbol);
    this.#label.textContent=clean(this.getAttribute('label'),54)||'Working files';
    this.#stage.querySelector('.count').textContent=`Current file / ${order(this.#files.length)} docs`;
    this.#stage.querySelector('.tray-state').textContent=!open?'Folder stored':this.#selected?'File selected':'Index visible';
    this.#renderDetail();this.#roving();
  }
  #renderDetail(){
    const open=this.open, file=open?this.#files.find(f=>f.id===this.#selected):null;
    this.#detail.toggleAttribute('data-selected',Boolean(file));
    const head=node('p','DOCUMENT DETAIL','top-label'), children=[head];
    if(file){
      const spec=[file.format,file.revision].filter(Boolean).join(' · ');
      children.push(art(file.kind),node('h2',file.title));
      if(spec)children.push(node('p',spec,'spec'));
      if(file.description||file.subtitle)children.push(node('p',file.description||file.subtitle,'intro'));
      if(file.checks.length){const list=node('ul');list.append(...file.checks.map(s=>node('li',s)));children.push(list);}
    }else{
      const picture=node('div','','empty-art');picture.setAttribute('aria-hidden','true');
      picture.innerHTML='<svg width="74" height="47" viewBox="0 0 74 47" fill="none"><path d="M7 12V9q0-4 4-4h18l7 7h29q4 0 4 4v23H7z" fill="#dce5eb" stroke="#8098ab"/><path d="M4 17h66l-6 24H11z" fill="#fbf8e9" stroke="#8098ab"/><path d="M28 29h18" stroke="#8098ab"/></svg>';
      children.push(picture,node('h2',open?'Choose a file':'Ready to open'),node('p',open?'Select an index card to inspect its metadata.':`${this.#files.length} files in the active review set.`,'intro'));
      if(this.#files.length){const list=node('ul');list.append(...this.#files.slice(0,5).map(f=>node('li',f.title)));children.push(list);}
    }
    if(open&&this.#files.length>3){
      const group=node('label','Jump to file','jump'),select=node('select');
      select.setAttribute('aria-label','Jump to file');
      const placeholder=node('option','Choose a file');placeholder.value='';select.append(placeholder);
      for(const f of this.#files){const o=node('option',f.title);o.value=f.id;select.append(o);}
      select.value=file?.id??'';
      select.addEventListener('change',e=>{
        const i=this.#files.findIndex(f=>f.id===e.currentTarget.value);
        if(i<0)return;
        this.#select(i,'keyboard');
        this.#detail.querySelector('select')?.focus({preventScroll:true});
        this.#cards[i]?.scrollIntoView({block:'nearest',inline:'nearest'});
      });
      group.append(select);children.push(group);
    }
    children.push(node('p',file?`Selected / ${file.title}`:open?'Open / index visible':'Closed / index stored','state'));
    this.#detail.replaceChildren(...children);
  }
}
if(globalThis.customElements&&!customElements.get('iw-folder-index-rail'))customElements.define('iw-folder-index-rail',FolderIndexRail);
