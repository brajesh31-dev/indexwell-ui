# Indexwell performance

The gallery is a catalog; the demos are working controls. Measure the gallery, the standalone interaction, and the component archive independently. A gallery image can add network work without changing the runtime package, and a small archive can still contain a costly event handler.

## Contents

- [Measured local checkpoint](#measured-local-checkpoint)
- [Repeat the measurements](#repeat-the-measurements)
- [Profile each interaction](#profile-each-interaction)
- [Review before merging](#review-before-merging)

## Measured local checkpoint

These observations are for a static build of `de2a5a6285312a62281011aa4dd80cf1da4b025d`, served on loopback in headless Chromium 159.0.8154.59. Each navigation started in a fresh context at the listed viewport; no input or scroll occurred. Resource entries were collected at network idle. The counts include the document. The narrow loads use a desktop engine at a narrow viewport, not a physical handset.

| Route | Viewport | Response bodies | Decoded bytes | External image bytes |
| --- | --- | ---: | ---: | ---: |
| Gallery | 390 × 844 | 6 | 35,141 | 15,301 across 4 SVG requests |
| Gallery | 1366 × 900 | 8 | 43,102 | 23,262 across 6 SVG requests |
| Archive Selection Basket demo | 390 × 844 | 2 | 16,824 | 0 |
| Citation Slip demo | 390 × 844 | 2 | 15,125 | 0 |
| Edition Proof demo | 390 × 844 | 3 | 14,697 | 2,829 across 1 SVG requests |
| Finding Aid Search demo | 390 × 844 | 3 | 15,665 | 2,861 across 1 SVG requests |
| Folder Index Rail demo | 390 × 844 | 2 | 22,306 | 0 |
| Label Press demo | 390 × 844 | 2 | 15,791 | 0 |
| Reference Ledger demo | 390 × 844 | 2 | 18,826 | 0 |
| Review Triage Tray demo | 390 × 844 | 2 | 18,385 | 0 |
| Revision Spine demo | 390 × 844 | 2 | 18,295 | 0 |
| Shelf Date Span demo | 390 × 844 | 2 | 20,736 | 0 |
| Composed date and shortlist example | 390 × 844 | 3 | 33,825 | 0 |

The demos request all markup and the standalone module. Inline art counts toward those responses, not toward external image requests. The staged site measured **433,908 bytes across 86 files**. This is the whole output including pages that aren't requested on an initial visit. It is not the CDN transfer size, decoded pixel memory, or a latency measurement. Re-measure specifically for those questions.

Local `npm pack --dry-run --json` reported:

| Component | Candidate version | Packed bytes | Unpacked bytes |
| --- | --- | ---: | ---: |
| Archive Selection Basket | 1.0.0 | 7,872 | 21,068 |
| Citation Slip | 1.0.0 | 8,281 | 20,914 |
| Edition Proof | 1.0.0 | 7,156 | 17,781 |
| Finding Aid Search | 1.0.0 | 7,435 | 17,877 |
| Folder Index Rail | 1.0.0 | 9,739 | 25,877 |
| Label Press | 1.0.0 | 7,416 | 19,597 |
| Reference Ledger | 1.0.0 | 8,126 | 23,080 |
| Review Triage Tray | 1.0.0 | 8,501 | 22,034 |
| Revision Spine | 1.0.0 | 8,235 | 21,378 |
| Shelf Date Span | 1.0.0 | 9,675 | 25,566 |


Each dry run listed five files: module, declaration, manifest, README, and license. These are local measurements, separate from the checksums of published packages.

## Repeat the measurements

Use Node 22 or newer. From a complete checkout, build and serve the output rather than the source directory:

```sh
npm run build
npm run serve -- dist
```

In separate fresh browser contexts, open `http://127.0.0.1:4177/` and the demo routes. Set the viewport before load; for a comparable cold baseline, disable the browser cache and do not scroll. Once requests finish, use this in DevTools:

```js
const entries = [
  ...performance.getEntriesByType('navigation'),
  ...performance.getEntriesByType('resource'),
];
const bytes = rows => rows.reduce((sum, row) => sum + row.decodedBodySize, 0);
const images = entries.filter(row => row.initiatorType === 'img');
console.table({
  initial: { count: entries.length, decodedBytes: bytes(entries) },
  images: { count: images.length, decodedBytes: bytes(images) },
});
```

Confirm status, initiator, and file type in the network panel. A zero in this table can mean an inline resource or a resource whose timing data the browser does not expose; it does not by itself prove there was no work. Measure a full gallery scroll separately to catch deferred requests. To compare other boundaries from the same revision:

```sh
find dist -type f -exec wc -c {} + | awk '$2 != "total" {n++; bytes+=$1} END {print n, bytes}'
npm pack --dry-run --json ./components/*
```

Look for accidental additions to package file lists, including gallery art, test fixtures, and unrelated component modules. Use the separate [release checks](RELEASE.md) when testing actual published bytes.

## Profile each interaction

The reviewed routes have no continuous JavaScript render loop: events drive state changes, and effects are bounded. Profile both idle and interaction time to catch changes to that design. In the Performance panel, record a few seconds at rest, an intentional activation, a canceled gesture where supported, and a second activation. Repeat with reduced motion on. Keep asset set, browser version, viewport, and input method fixed when comparing traces.

| Component | Scheduling and state boundary | What to inspect |
| --- | --- | --- |
| [Folder Index Rail](../components/folder-index-rail/index.js) | Native input commits open, close, or selection. The one-shot animation frame after keyboard opening moves focus; the pocket and cards use CSS transitions. | Watch rapid open/close for stale focus work, and inspect large allowed file sets for unnecessary detail rebuilds. No transition should gate selection. |
| [Review Triage Tray](../components/review-triage-tray/index.js) | Pointer movement previews a destination; only a valid release commits a move. The native Move control reaches the same state. The commit accent is bounded. | Record a valid drop, an invalid drop, and Escape. Check hit testing and layout under repeated movement and verify that the undo stack grows only on accepted moves. |
| [Revision Spine](../components/revision-spine/index.js) | Scrubbing previews revisions without multiplying committed events. Drag release or a keyboard/native change selects the revision. Detail feedback is a short effect. | Compare long and short records, Home/End, rapid scrubs, and cancellation. Inspect input handler and geometry costs without converting previews into commits. |
| [Label Press](../components/label-press/index.js) | Applying, removing, or undoing a label updates committed state; the stamp is decorative. New effects replace old ones; reduced motion and disconnection cancel the animation. | Toggle labels rapidly, undo, and change records. Look for lingering animations, repeated status updates, or state work after disconnection. |
| [Reference Ledger](../components/reference-ledger/index.js) | Choosing endpoints is a preview; explicit link/unlink commits. | Audit repeated previews and undo for unnecessary relation redraws. |
| [Archive Selection Basket](../components/archive-selection-basket/index.js) | Edits update a bounded local set; only entry settles. Handoff is a separate event. | Check fast adds/removes and refused adds at capacity. |
| [Citation Slip](../components/citation-slip/index.js) | Formats are local; copy snapshots the displayed text before waiting for browser permission. | Change the visible record while copy is pending and compare bytes with the receipt. |
| [Shelf Date Span](../components/shelf-date-span/index.js) | Brush motion updates a draft window; only Apply commits. | Trace rapid drag and Escape to ensure preview work stays bounded. |
| [Edition Proof](../components/edition-proof/index.js) | Stable IDs align fields; changes-only modifies visibility, not source state. | Inspect long values and repeated moves between differences at a narrow viewport. |
| [Finding Aid Search](../components/finding-aid-search/index.js) | A bounded local query renders ordered results; opening takes explicit input. | Type a quick query, clear it, and confirm the result count and focus settle without extra navigation. |

Track style recalculation, layout, paint, and long main-thread tasks. When changing listeners or effects, test detach/reconnect and interruption as well as normal completion. Never move the commit boundary to a transition callback, and do not use reduced motion as a substitute for optimizing the standard path.

## Review before merging

- Attach baseline and candidate revisions, routes, browser/version, viewport, cache and throttling settings, and the trace or request log. Note whether an event was real, emulated, or synthetic.
- Explain new requests or byte growth at the boundary where it occurs. Preserve legibility and independently useful demo art rather than treating image removal as the default optimization.
- Confirm that committed values, cancellation, focus, and keyboard alternatives still pass the [behavioral tests](TESTING.md). Use [Browser and input support](BROWSER_SUPPORT.md) to describe the evidence accurately.
- Check the exact hosted revision before publishing a deployed claim. Report package, local demo, and hosted results separately.
