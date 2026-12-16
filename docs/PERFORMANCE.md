# Indexwell performance

The gallery is a catalog; the demos are working controls. Measure the gallery, the standalone interaction, and the component archive independently. A gallery image can add network work without changing the runtime package, and a small archive can still contain a costly event handler.

## Contents

- [Measured local checkpoint](#measured-local-checkpoint)
- [Repeat the measurements](#repeat-the-measurements)
- [Profile the four interactions](#profile-the-four-interactions)
- [Review before merging](#review-before-merging)

## Measured local checkpoint

These observations are for a static build of `1df1a34a367caac85a6edc50923fd1fdc9126b02`, served on loopback and opened in headless Chromium 159.0.8154.59. Each navigation started in a fresh browser context at the listed viewport; no input or scroll occurred, and the resource entries were collected after the page went network-idle. The counts include the document. The narrow runs below used desktop Chromium at a narrow viewport, not a physical handset.

| Route | Viewport | Response bodies | Decoded bytes | External image bytes |
| --- | --- | ---: | ---: | ---: |
| Gallery | 390 × 844 | 6 | 25,939 | 15,301 across 4 SVG requests |
| Gallery | 1366 × 900 | 6 | 25,939 | 15,301 across 4 SVG requests |
| Folder Index Rail demo | 390 × 844 | 2 | 22,306 | 0 |
| Review Triage Tray demo | 390 × 844 | 2 | 18,385 | 0 |
| Revision Spine demo | 390 × 844 | 2 | 18,295 | 0 |
| Label Press demo | 390 × 844 | 2 | 15,791 | 0 |

The demos request HTML and the component module; art encoded inline counts toward those responses, not toward external image requests. The staged site was **213,663 bytes across 44 files**. This is the whole output, including materials not requested by a single visit. Decoded response sizes are not CDN transfer sizes, decoded pixel memory, or timing data. Re-measure hosted bytes and browser timings independently if needed.

Local `npm pack --dry-run --json` on the same checkpoint reported:

| Component | Candidate version | Packed bytes | Unpacked bytes |
| --- | --- | ---: | ---: |
| Folder Index Rail | 1.0.0 | 9,739 | 25,877 |
| Review Triage Tray | 1.0.0 | 8,501 | 22,034 |
| Revision Spine | 1.0.0 | 8,235 | 21,378 |
| Label Press | 1.0.0 | 7,416 | 19,597 |

Each dry run listed five files: the entry module, TypeScript declaration, package manifest, README, and license. These pack measurements do **not** establish publication, registry contents, or the size of an independently published archive.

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
npm pack --dry-run --json ./components/folder-index-rail ./components/review-triage-tray ./components/revision-spine ./components/label-press
```

Look for accidental additions to package file lists, including gallery art, test fixtures, and unrelated component modules. Use the separate [release checks](RELEASE.md) when testing actual published bytes.

## Profile the four interactions

The reviewed routes have no continuous JavaScript render loop: events drive state changes, and effects are bounded. Profile both idle and interaction time to catch changes to that design. In the Performance panel, record a few seconds at rest, an intentional activation, a canceled gesture where supported, and a second activation. Repeat with reduced motion on. Keep asset set, browser version, viewport, and input method fixed when comparing traces.

| Component | Scheduling and state boundary | What to inspect |
| --- | --- | --- |
| [Folder Index Rail](../components/folder-index-rail/index.js) | Native input commits open, close, or selection. The one-shot animation frame after keyboard opening moves focus; the pocket and cards use CSS transitions. | Watch rapid open/close for stale focus work, and inspect large allowed file sets for unnecessary detail rebuilds. No transition should gate selection. |
| [Review Triage Tray](../components/review-triage-tray/index.js) | Pointer movement previews a destination; only a valid release commits a move. The native Move control reaches the same state. The commit accent is bounded. | Record a valid drop, an invalid drop, and Escape. Check hit testing and layout under repeated movement and verify that the undo stack grows only on accepted moves. |
| [Revision Spine](../components/revision-spine/index.js) | Scrubbing previews revisions without multiplying committed events. Drag release or a keyboard/native change selects the revision. Detail feedback is a short effect. | Compare long and short records, Home/End, rapid scrubs, and cancellation. Inspect input handler and geometry costs without converting previews into commits. |
| [Label Press](../components/label-press/index.js) | Applying, removing, or undoing a label updates committed state; the stamp is decorative. New effects replace old ones; reduced motion and disconnection cancel the animation. | Toggle labels rapidly, undo, and change records. Look for lingering animations, repeated status updates, or state work after disconnection. |

Track style recalculation, layout, paint, and long main-thread tasks. When changing listeners or effects, test detach/reconnect and interruption as well as normal completion. Never move the commit boundary to a transition callback, and do not use reduced motion as a substitute for optimizing the standard path.

## Review before merging

- Attach baseline and candidate revisions, routes, browser/version, viewport, cache and throttling settings, and the trace or request log. Note whether an event was real, emulated, or synthetic.
- Explain new requests or byte growth at the boundary where it occurs. Preserve legibility and independently useful demo art rather than treating image removal as the default optimization.
- Confirm that committed values, cancellation, focus, and keyboard alternatives still pass the [behavioral tests](TESTING.md). Use [Browser and input support](BROWSER_SUPPORT.md) to describe the evidence accurately.
- Check the exact hosted revision before publishing a deployed claim. Report package, local demo, and hosted results separately.
