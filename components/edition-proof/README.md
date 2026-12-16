# Edition Proof

Compare two archive editions by stable field identity. Edition Proof is a read-only Indexwell UI component: it answers which catalogue fields were added, dropped or revised without editing, restoring, or uploading either edition.

## Contents

- [Installation](#installation)
- [Compare two editions](#compare-two-editions)
- [Comparison rules](#comparison-rules)
- [Interaction and focus](#interaction-and-focus)
- [Events and state](#events-and-state)
- [Verification and license](#verification-and-license)

## Installation

Install the scoped package from GitHub Packages with an account that has registry read access. Put credentials in the user or CI environment, not your repository:

```sh
npm config set @brajesh31-dev:registry https://npm.pkg.github.com
npm install @brajesh31-dev/edition-proof
```

The browser entry point is dependency-free. To serve it without a build tool, download `index.js` from the component's release, place it beside your app, and import `./index.js` from a module script. Do not point a browser import at the npm package page.

## Compare two editions

```html
<iw-edition-proof id="proof"></iw-edition-proof>
<script type="module">
  import '@brajesh31-dev/edition-proof';
  const proof = document.querySelector('#proof');
  proof.beforeFields = [
    { id: 'title', label: 'Title', value: 'Harbour soundings' },
    { id: 'call-number', label: 'Call number', value: 'MAP / 0041' },
    { id: 'abstract', label: 'Abstract', value: '' }
  ];
  proof.afterFields = [
    { id: 'title', label: 'Title', value: 'Harbour soundings' },
    { id: 'call-number', label: 'Call number', value: 'MAP / 0041-A' },
    { id: 'rights', label: 'Rights', value: 'Reading room use' }
  ];
</script>
```

Bundle the bare import or resolve it through an import map. In a test or server process, `normalizeEditionFields` and `compareEditionFields` can be imported without a DOM; constructing the custom element still requires a browser.

## Comparison rules

| Status | Earlier field | Later field |
| --- | --- | --- |
| Added | Missing | Present, even if empty |
| Removed | Present, even if empty | Missing |
| Changed | Present | Different literal value |
| Unchanged | Present | Identical literal value |

A missing field is `null` in a comparison row and appears as **Not present**. A field supplied with `value: ''` is present and displays **Empty value**. Spaces, capitalization and line breaks are significant; matching is exact, not fuzzy, and there is no word-level diff. A label is presentation metadata, so a label rename alone is not a value change. The later label wins on matched rows. Earlier order is preserved; new fields follow in later order.

IDs are nonempty strings after trimming, case-sensitive, and truncated to 96 characters; use identifiers below that length to avoid collisions. Each side processes its first 64 input entries, skipping invalid records and keeping the first valid record per ID. Labels are trimmed and limited to 160 characters, falling back to the ID. Values must be strings and are bounded to 4,000 UTF-16 code units. Host code should shorten longer input deliberately before comparison to avoid treating differences beyond the cap as identical. All values render as literal text, not HTML.

## Interaction and focus

- Use the native **Show changes only** checkbox with Space, a pointer, or touch. It filters the table and updates the count without changing either edition.
- **Next difference** focuses a field heading, highlights the row on the paper proof, and wraps at the end. The first activation chooses the first difference. Use Shift+Tab to return toward the controls from a focused field heading. The button is exposed as unavailable when there are no differences.
- The table has native Field, Before, and After column headers and named row headers. The status shows the current position/field or the visible count. Whether changes are shown never depends on color alone.
- The difference marker settles briefly on navigation; reduced motion skips its animation. There is no idle animation.
- The interaction neither persists changes nor sends anything over the network. It displays data intentionally provided by its host. Avoid passing records that the current viewer is not allowed to see.

## Events and state

`beforeFields` and `afterFields` return copies and accept new arrays. `changesOnly` defaults to `false`; set it explicitly for a filtered initial view. `value` returns copies of the two arrays and all comparison rows, plus the current filter. None of those getters leak mutable internal state.

Only the native filter interaction emits `editionprooffilter`. Its detail is immutable and includes `before`, `after`, `rows`, `changesOnly`, and `visibleCount`. The event bubbles across a containing shadow boundary. Host property assignments and **Next difference** do not emit it.

```js
proof.addEventListener('editionprooffilter', ({ detail }) => {
  // Reflect the visible count elsewhere in the host, not in the records.
  indicator.textContent = String(detail.visibleCount);
});
```

## Verification and license

Run `node --test components/edition-proof/test/*.test.js` from the repository root. Serve the repository and visit `components/edition-proof/demo.html` to check the native controls, wrapped navigation, empty-versus-missing labels, and narrow layout. The shipped package includes the browser module and TypeScript declarations; demo artwork lives in the repository.

Original component and artwork are licensed under the [MIT License](LICENSE).
