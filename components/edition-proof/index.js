const LIMIT = 64;
const literal = (value, limit) => typeof value === 'string' ? value.slice(0, limit) : '';
export function normalizeEditionFields(fields) {
  const seen = new Set();
  return (Array.isArray(fields) ? fields.slice(0, LIMIT) : []).flatMap(field => {
    const id = literal(field?.id, 96).trim();
    if (!id || seen.has(id) || typeof field?.value !== 'string') return [];
    seen.add(id);
    return [{id, label: literal(field.label, 160).trim() || id, value: literal(field.value, 4000)}];
  });
}

export function compareEditionFields(before, after) {
  const earlier = new Map(normalizeEditionFields(before).map(field => [field.id, field]));
  const later = new Map(normalizeEditionFields(after).map(field => [field.id, field]));
  return [...new Set([...earlier.keys(), ...later.keys()])].map(id => {
    const a = earlier.get(id), b = later.get(id);
    return {
      id, label: b?.label ?? a.label, before: a?.value ?? null, after: b?.value ?? null,
      status: !a ? 'added' : !b ? 'removed' : a.value !== b.value ? 'changed' : 'unchanged'
    };
  });
}

const style = `
:host{display:block;color:#252a48;font:1rem/1.48 system-ui,sans-serif}
*,*::after{box-sizing:border-box}
section{--rule:#d6cec0;--red:#8c352e;background:#f2ebde;border:1px solid var(--rule);padding:clamp(.75rem,3vw,1.65rem);border-radius:4px}
.tools{display:flex;justify-content:space-between;gap:.4rem .9rem;flex-wrap:wrap;align-items:center;padding-bottom:.9rem}
label,button{min-height:44px;display:inline-flex;align-items:center;gap:.55rem}
input{accent-color:#353e74;width:1.1rem;height:1.1rem;margin:0}
button{border:1px solid #a8a1af;background:#fbf6ec;color:inherit;padding:0 .7rem;font:inherit;border-radius:3px}
button[aria-disabled=true]{opacity:.66}
button:focus-visible,input:focus-visible,h3:focus{outline:2px solid #393d77;outline-offset:3px}
output{display:block;padding:.25rem 0 .75rem;color:#5a5163;font-size:.875rem}
.sheet{position:relative;padding:.4rem .6rem .65rem;background:#fffaf0;border:1px solid #cec4b5;box-shadow:3px 3px 0 #e6dbca,4px 4px 0 #cfc3b4}
table{border-collapse:collapse;width:100%;table-layout:fixed}
th,td{text-align:left;vertical-align:top;padding:.6rem .4rem;overflow-wrap:anywhere;border-bottom:1px solid var(--rule)}
thead th{color:#444e83;letter-spacing:.08em;text-transform:uppercase;font-size:.735rem;border-bottom:2px solid #555e8b}
thead th:first-child{width:29%}
td{white-space:pre-wrap;font-family:Georgia,serif}
td+td,thead th+th{border-left:1px solid var(--rule)}
h3{font-size:.9rem;line-height:1.3;margin:0}
.mark{font-size:.725rem;display:block;font-weight:600;color:#595363;margin-top:.25rem}
tr:not([data-status=unchanged]) .mark{color:var(--red)}
tr[data-current] th{box-shadow:inset 3px 0 var(--red);background:#f8ede0}
tr[data-current] td{background:#fcf2e7}
tr[data-current] .mark{animation:tab-settle 240ms cubic-bezier(.2,.7,.2,1)}
@keyframes tab-settle{from{transform:translateX(-.32rem);opacity:.55}to{transform:translateX(0);opacity:1}}
em{color:#5c5361;font:italic .82rem system-ui,sans-serif}
.empty{margin:0;padding:.6rem .3rem}
[hidden]{display:none !important}
@media(max-width:420px){.sheet{padding:.3rem}th,td{padding:.55rem .3rem}thead th:first-child{width:30%}}
@media(prefers-reduced-motion:reduce){tr[data-current] .mark{animation:none}}
`;

const Base = globalThis.HTMLElement ?? class {};
export class EditionProof extends Base {
  #before = [];
  #after = [];
  #changesOnly = false;
  #current = null;
  #body; #filter; #next; #status; #table; #empty;

  constructor() {
    super();
    const root = this.attachShadow({mode:'open'});
    root.innerHTML = `<style>${style}</style><section aria-label="Edition proof"><div class="tools"><label><input type="checkbox">Show changes only</label><button type="button">Next difference</button></div><output aria-live="polite" aria-label="Edition proof status"></output><div class="sheet"><table aria-label="Edition field comparison"><thead><tr><th scope="col">Field</th><th scope="col">Before</th><th scope="col">After</th></tr></thead><tbody></tbody></table><p class="empty" hidden></p></div></section>`;
    this.#body = root.querySelector('tbody');
    this.#filter = root.querySelector('input');
    this.#next = root.querySelector('button');
    this.#status = root.querySelector('output');
    this.#table = root.querySelector('table');
    this.#empty = root.querySelector('.empty');
    this.#filter.addEventListener('change', () => {
      if (this.#changesOnly === this.#filter.checked) return;
      this.changesOnly = this.#filter.checked;
      const value = this.value;
      const detail = Object.freeze({
        before: Object.freeze(value.before.map(Object.freeze)),
        after: Object.freeze(value.after.map(Object.freeze)),
        rows: Object.freeze(value.rows.map(Object.freeze)),
        changesOnly: value.changesOnly, visibleCount: this.#body.rows.length
      });
      this.dispatchEvent(new CustomEvent('editionprooffilter',{detail,bubbles:true,composed:true}));
    });
    this.#next.addEventListener('click', () => this.#focusDifference());
    this.#draw();
  }

  connectedCallback() {
    for (const key of ['beforeFields','afterFields','changesOnly']) {
      if (Object.prototype.hasOwnProperty.call(this,key)) {
        const value = this[key];
        delete this[key];
        this[key] = value;
      }
    }
  }
  get beforeFields() { return this.#before.map(field => ({...field})); }
  set beforeFields(value) { this.#before = normalizeEditionFields(value); this.#current = null; this.#draw(); }
  get afterFields() { return this.#after.map(field => ({...field})); }
  set afterFields(value) { this.#after = normalizeEditionFields(value); this.#current = null; this.#draw(); }
  get changesOnly() { return this.#changesOnly; }
  set changesOnly(value) { this.#changesOnly = Boolean(value); this.#draw(); }
  get value() { return {before:this.beforeFields, after:this.afterFields, rows:compareEditionFields(this.#before,this.#after), changesOnly:this.#changesOnly}; }

  #focusDifference() {
    const rows = [...this.#body.rows].filter(row => row.dataset.status !== 'unchanged');
    if (!rows.length) return;
    const current = rows.findIndex(row => row.dataset.field === this.#current);
    const next = rows[(current + 1) % rows.length];
    this.#body.querySelector('[data-current]')?.removeAttribute('data-current');
    this.#current = next.dataset.field;
    next.setAttribute('data-current','');
    next.querySelector('h3').focus({preventScroll:true});
    next.scrollIntoView({block:'nearest',inline:'nearest'});
    this.#status.textContent = `Difference ${(current + 1) % rows.length + 1} of ${rows.length}: ${next.querySelector('h3').textContent}.`;
  }

  #draw() {
    const previous = this.shadowRoot.activeElement?.closest('tr')?.dataset.field;
    const rows = this.value.rows;
    const visible = this.#changesOnly ? rows.filter(row => row.status !== 'unchanged') : rows;
    const differenceCount = rows.filter(row => row.status !== 'unchanged').length;
    const doc = this.ownerDocument;
    const fragment = doc.createDocumentFragment();
    for (const data of visible) {
      const row = doc.createElement('tr');
      row.dataset.status = data.status;
      row.dataset.field = data.id;
      if (this.#current === data.id) row.setAttribute('data-current','');
      const title = doc.createElement('th');
      title.scope = 'row';
      const heading = doc.createElement('h3');
      heading.tabIndex = -1;
      heading.textContent = data.label;
      const mark = doc.createElement('span');
      mark.className = 'mark';
      mark.textContent = data.status[0].toUpperCase() + data.status.slice(1);
      title.append(heading, mark);
      row.append(title);
      for (const value of [data.before,data.after]) {
        const cell = doc.createElement('td');
        if (value === null || value === '') {
          const hint = doc.createElement('em');
          hint.textContent = value === null ? 'Not present' : 'Empty value';
          cell.append(hint);
        } else cell.textContent = value;
        row.append(cell);
      }
      fragment.append(row);
    }
    this.#body.replaceChildren(fragment);
    this.#filter.checked = this.#changesOnly;
    this.#next.setAttribute('aria-disabled', String(differenceCount === 0));
    this.#table.hidden = !visible.length;
    this.#empty.hidden = !!visible.length;
    this.#empty.textContent = rows.length ? 'No differences in these fields.' : 'No fields to compare.';
    this.#status.textContent = `${differenceCount} ${differenceCount === 1 ? 'difference' : 'differences'} · ${visible.length} of ${rows.length} fields shown.`;
    if (previous !== undefined) {
      const target = [...this.#body.rows].find(row => row.dataset.field === previous)?.querySelector('h3');
      (target ?? this.#filter).focus({preventScroll:true});
    }
  }
}
if (globalThis.customElements && !customElements.get('iw-edition-proof')) customElements.define('iw-edition-proof',EditionProof);
