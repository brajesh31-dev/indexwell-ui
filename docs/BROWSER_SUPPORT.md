# Indexwell browser and input support

Indexwell uses native HTML controls and independent custom elements. This guide identifies the tested paths and the requirements for extending support evidence. It is not a promise about every browser or device that implements Custom Elements.

## Contents

- [Evidence for the ten-control gallery](#evidence-for-the-ten-control-gallery)
- [Preview and reproduce locally](#preview-and-reproduce-locally)
- [Embedding and input constraints](#embedding-and-input-constraints)
- [Reduced motion preserves the result](#reduced-motion-preserves-the-result)
- [Review another environment](#review-another-environment)

## Evidence for the ten-control gallery

The checked routes are the gallery and isolated component demos from local static build `de2a5a6285312a62281011aa4dd80cf1da4b025d`. Playwright ran against headless Chromium 159.0.8154.59. The scripts do not establish version floors or mark Firefox, WebKit, retail Chromium variants, iOS, Android hardware, stylus input, or screen readers as verified.

| Control | Desktop Chromium path | Narrow Chromium path |
| --- | --- | --- |
| Folder Index Rail | Open with keyboard, move roving focus, inspect a file, close with Escape and restore focus, use the overflow chooser, and render labels as text. | 390 × 844, emulated touch and reduced motion; open and select using touch. |
| Review Triage Tray | Change a lane with the native Move control; confirm real drag, cancellation, and undo. | 390 × 844, emulated touch and reduced motion; use the Move control without needing a touchscreen drag. |
| Revision Spine | Use keyboard bounds, scrub provisionally with the pointer, cancel with Escape, and commit one accepted revision. | 390 × 844, emulated touch and reduced motion; choose a revision via the native slider. |
| Label Press | Apply and remove labels with the keyboard, undo, switch records, and check state isolation and safe text. | 390 × 844, emulated touch and reduced motion; apply and undo without requiring the decorative stamp effect. |
| Reference Ledger | Choose endpoints without mutating committed links; link, unlink, and undo. | Tap to link with reduced motion; confirm one accepted relation. |
| Archive Selection Basket | Add in order, reject over-capacity, remove, clear, undo, and hand off once. | Tap a native checkbox in a 390 × 844 emulated touch viewport. |
| Citation Slip | Change formats separately from copying, then compare real clipboard bytes and pending record snapshots. | Deny clipboard access deterministically; complete the native manual selection fallback. |
| Shelf Date Span | Enter dates, reject inverted boundaries, apply inclusively, and cancel a provisional brush with Escape. | Apply a one-day span by touch at 390 × 844 with reduced motion. |
| Edition Proof | Compare blanks with missing fields, filter, move keyboard focus among changes, and preserve source state. | Toggle changes-only with touch; no horizontal overflow. |
| Finding Aid Search | Rank titles and metadata, search without navigation, apply a type facet, and explicitly open a result with one event. | Tap a local result at 390 × 844 with reduced motion. |
| Composed example | Filter first, then choose and hand off a local record. The preview leaves the basket unchanged until Apply. | Run the same scenario at 390 CSS pixels with reduced motion. |

Touch emulation exercises named touch paths and narrow layout, but does not describe gesture latency, native scrolling on mobile hardware, or accessibility-service behavior. A pass on localhost also does not prove that a public revision is deployed.

## Preview and reproduce locally

Use Node 22 or newer. If browser tooling is already installed, the demos and their test fixtures can run offline. For a new setup, the first two commands require access to the development dependency and browser binary distribution:

```sh
npm ci --ignore-scripts
npx --no-install playwright install chromium
npm run build
npm run test:browser
node scripts/triage-browser.mjs
node scripts/revision-browser.mjs
node scripts/label-press-browser.mjs
node scripts/reference-ledger-browser.mjs
node scripts/archive-selection-basket-browser.mjs
node scripts/citation-slip-browser.mjs
node scripts/shelf-date-span-browser.mjs
node scripts/edition-proof-browser.mjs
node scripts/finding-aid-search-browser.mjs
node scripts/composition-browser.mjs
```

Each browser script can use a separately started local server if `INDEXWELL_URL` points to it (with a trailing slash). The normal built-preview command is `npm run serve -- dist`; open the printed loopback address. Use the standalone demo to reproduce issues, without assuming the gallery is part of the runtime. See [Testing](TESTING.md) for manual checks and candidate evidence details.

## Embedding and input constraints

Serve modules with a JavaScript MIME type over HTTP for local work or HTTPS for production. Do not use `file:` URLs to verify them. These modules use native ES modules, Custom Elements, Shadow DOM, buttons, or form inputs. The folder disclosure uses `inert` for its closed group. Drag and scrub surfaces use Pointer Events and pointer capture, and some commit accents use Web Animations. There is no bundled polyfill.

Preserve names and ordinary focus order when styling or embedding. Test Tab entry and exit, reverse navigation, and the controls' own shortcuts. For the tray and spine, exercise native inputs as well as the pointer gestures; do not impose a document-wide touch or scroll override to make a drag work. A custom page that obscures controls or remounts the element on every event can introduce issues absent in the standalone demo.

## Reduced motion preserves the result

Reduced motion is a different presentation of the same command, not a browser support tier. Folder Index Rail removes the reveal transitions; the other controls avoid or cancel decorative commit effects according to their implementation. Verify that the named controls, accepted action, state event, focus, and readout remain correct. Also test changing the preference during the session where supported: an in-flight effect must not become a prerequisite for a label or selection to commit.

## Review another environment

1. Start with a named browser version, engine, OS/device, viewport, zoom, input method, and reduced-motion setting. Record the exact source or hosted revision.
2. Verify the first visible render, then use pointer and keyboard to complete a real task. Check both a no-op and an interrupted interaction; exercise native destinations or selectors when drag is optional.
3. Test touch and surrounding page scroll on the claimed hardware. Do not extrapolate from reduced motion, forced colors, or narrow emulation to an untested device.
4. For assistive-technology evidence, record the named browser and screen reader together. Check spoken names, focus, and result announcements, and note any duplication. Use the [accessibility guide](ACCESSIBILITY.md) for criteria.
5. Report what failed or was not exercised, rather than assigning a pass to an entire browser on the basis of a successful first render. Use [Support](../SUPPORT.md) with the smallest repeatable sequence and expected versus observed behavior.

Claim hosted or packaged compatibility only after repeating the checks in the corresponding channel. See [Release verification](RELEASE.md) for exact-revision and artifact evidence.
