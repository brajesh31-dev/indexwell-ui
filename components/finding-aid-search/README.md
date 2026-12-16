# Finding Aid Search

A small browser-side search panel for curated archive records. A reviewer can enter a title fragment, a reference such as `CH-014`, or a few descriptive words, narrow by archive type, and explicitly select a record. The panel does not follow links or inspect files.

## Contents

- [Install](#install)
- [Connect a catalogue](#connect-a-catalogue)
- [Matching and ranking](#matching-and-ranking)
- [Keyboard, touch and announcements](#keyboard-touch-and-announcements)
- [State and selection](#state-and-selection)
- [Scope and verification](#scope-and-verification)

## Install

Configure the GitHub Packages scope and install with registry read access. Keep credentials outside project files.

```sh
npm config set @brajesh31-dev:registry https://npm.pkg.github.com
npm install @brajesh31-dev/finding-aid-search
```

Import the package through your bundler or import map. For a build-free site, put the released `index.js` next to your page and load it as a module with a relative URL.

## Connect a catalogue

```html
<iw-finding-aid-search id="catalogue"></iw-finding-aid-search>
<p id="reading-desk" role="status"></p>
<script type="module">
  import '@brajesh31-dev/finding-aid-search';
  const search = document.querySelector('#catalogue');
  search.records = [
    {
      id: 'harbor-charts',
      title: 'Harbor Charts',
      type: 'chart',
      summary: 'Approach channel and east quay surveys.',
      reference: 'CH-014'
    },
    { id: 'cafe-ledger', title: 'Café Ledger', type: 'register', reference: 'RG-038' }
  ];
  search.addEventListener('findingaidselect', ({ detail }) => {
    document.querySelector('#reading-desk').textContent =
      `Selected ${detail.record.title} (${detail.id})`;
  });
</script>
```

Pick stable IDs that do not change when titles or labels change. `id`, `title`, and `type` are required nonempty text; optional summaries and references default to empty. Type values are used verbatim by the native Archive type facet after trimming, so normalize type spelling consistently at the host boundary. Options follow first occurrence in the supplied catalogue.

## Matching and ranking

Case and combining marks are folded for matching (e.g. `CAFE` matches `Café`). Runs of nonletters and nonnumbers act as separators. Every query term must match a word prefix in the title, type, summary or reference. `har cha` finds Harbor Charts; `bor` does not. A hyphenated accession code like `CH-014` is searchable as `ch 014`. There is no fuzzy search, synonym expansion, locale-specific transliteration or typo correction.

Matches rank by exact title, full title beginning with the normalized query, every term matching the title, only some terms matching the title, and finally metadata-only. Ties and empty searches use input order. An active archive type is an exact filter, not a ranking hint. `searchFindingAid(records, query?, facet?)` and `normalizeFindingAidRecords(records)` are both usable in Node without a DOM. The pure search returns no results for an unknown nonempty facet; the component resets an unsupported assigned facet to all types so UI and state remain aligned.

## Keyboard, touch and announcements

- Enter in the search field does not navigate or select a record; results update as the input changes.
- Use Tab to move to the archive-type select, Clear search, then the result buttons. Activate a focused result with Enter or Space; touching a result has the same effect.
- Clear search resets both filters and returns focus to the search input.
- The results region includes a polite count and an explicit empty state. A few cards settle briefly only when the visible list changes after a user action. Reduced motion removes the movement.
- A host update preserves focus on the same result when possible, otherwise falls back to the search input.

## State and selection

| Property or event | Meaning |
| --- | --- |
| `records` | Curated source list; set with a new array. Getter returns copies. |
| `query` | Current search field text, up to 160 code units. |
| `facet` | Selected exact type, or empty string for all types. |
| `value` | Copies of normalized records and ranked results, plus current query and facet. |
| `findingaidselect` | Bubbling, composed event with immutable `{ id, record, query, facet }`, emitted only by explicit result-button activation. |

User filtering, programmatic property changes, and default rendering do not dispatch a selection. The component never opens URLs or writes host data. If a host uses a selected ID to navigate, the host owns that behavior and must independently authorize access.

## Scope and verification

The component processes the first 128 source entries; invalid entries are skipped and the first valid stable ID wins. Limits are 96 characters for ID and reference, 160 for title, 64 for type and 400 for summary. Values render as text, not HTML. The component has no requests, persistence, telemetry, file access, or idle animation. Use an authorized server-side search instead for a large or sensitive catalogue; anything sent to the component is visible to the browser.

Run `node --test components/finding-aid-search/test/*.test.js` from the repository root. Load `components/finding-aid-search/demo.html` from a local static server to try the native controls and see exact selection detail reflected in the reading desk. Original code and art are available under [MIT](LICENSE).
