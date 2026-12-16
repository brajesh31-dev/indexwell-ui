# Test Indexwell

Use the standalone component demos to verify what a visitor can do. A successful static build or attractive screenshot is not evidence that keyboard or touch navigation works.

## Contents

- [Preview from a local checkout](#preview-from-a-local-checkout)
- [Test the interaction contract](#test-the-interaction-contract)
- [Review Triage Tray scenarios](#review-triage-tray-scenarios)
- [Revision Spine scenarios](#revision-spine-scenarios)
- [Label Press scenarios](#label-press-scenarios)
- [Reference Ledger scenarios](#reference-ledger-scenarios)
- [Archive Selection Basket scenarios](#archive-selection-basket-scenarios)
- [Citation Slip scenarios](#citation-slip-scenarios)
- [Shelf Date Span scenarios](#shelf-date-span-scenarios)
- [Edition Proof scenarios](#edition-proof-scenarios)
- [Finding Aid Search scenarios](#finding-aid-search-scenarios)
- [Check presentation and assets](#check-presentation-and-assets)
- [Record a reproducible result](#record-a-reproducible-result)

## Preview from a local checkout

With Node 22 or newer, run the built-in loopback server from the repository root. This server does not need the development dependencies or a hosted service:

```sh
npm run serve
```

Open `http://127.0.0.1:4177/`, then follow the gallery's Folder Index Rail demo link. Set `PORT` to use a different port and stop the server with Ctrl+C. Use HTTP rather than a `file:` URL so browser modules load as they do in deployment. To test the staged output rather than the source tree, run `npm run build` and then `npm run serve -- dist`.

Use `npm test` for the Node tests. For the Playwright Chromium suite, install the locked development tooling with `npm ci --ignore-scripts`, install Chromium with `npx --no-install playwright install chromium`, and run `npm run test:browser`. The quality workflow also runs `node scripts/verify-doc-links.mjs` to check repository-relative documentation paths and Markdown headings. That check does not fetch external links or claim that GitHub rendered every diagram. A previously installed runner and browser binary can be used offline. If dependencies or the browser are missing while offline, use manual browser testing and report which checks actually ran.

## Test the interaction contract

| Check | Procedure | Pass condition |
| --- | --- | --- |
| Initial render | Open the demo in a fresh context and inspect the first folder. Reload. | The rail and any initial selection agree with the example content; no missing local assets or page errors. |
| Committed selection | Select one file and then another. Read the result and inspect the documented change signal. | The correct accepted state appears once per real change, in the same order. |
| Navigation without activation | Open with the keyboard, move focus using arrows or Home/End, and inspect the selected ID before activating. | Roving focus changes without changing `selectedId` or emitting a select event. |
| Keyboard and dismissal | Open with Space or Enter, activate a focused file, then press Escape. Repeat navigation with Shift+Tab. | Focus is visible; Escape publishes the close and restores focus to **Open folder**. |
| Touch | Try a selection and a neighboring page scroll in a narrow viewport. Interrupt a gesture if applicable. | Wanted input selects or scrolls accurately, and interrupted input does not publish a selection. |
| Reduced motion | Repeat normal activation and keyboard operations with the system or browser preference enabled. | The visible presentation can differ, but focus, accepted state, and output stay equivalent. |
| Repeated changes | Activate different files rapidly and click the current selection again. | No stale readout or transition result overrides the last accepted action; no duplicate changes for a no-op. |

When automating a check, drive it through buttons, links, key presses, and real browser pointer paths rather than assigning internal state. Assert the actual selected state and emitted values independently of timing. Prefer waiting for a documented stable result over inserting an arbitrary delay. Use a geometry check when a layout requirement cannot be tested with an accessible name or value.

## Review Triage Tray scenarios

Run `node scripts/triage-browser.mjs` after building the staged site. The browser follows the gallery link, uses the control through its labels, tests a real drag and Escape cancellation, then checks a narrow touch context with reduced motion.

| Move | What to verify |
| --- | --- |
| Native destination | Choose another lane via a record’s Move control. The record keeps its ID and one committed event identifies both lanes. |
| Direct drag | The preview may move, but the record is still in its original lane until a valid release. An invalid drop or Escape leaves it there. |
| Undo | Undo restores the previous lane and announces the committed result. A single move must not create several undo steps. |
| Layout and input | At 390 px, the lanes stack without horizontal page overflow; a touch visitor can use the move control without dragging. |

## Revision Spine scenarios

Run `node scripts/revision-browser.mjs` with a staged gallery. Test the unchanged committed ID during a scrub, one event at release, Escape without an event, and Home/End keyboard bounds. Use the native slider in a narrow reduced-motion context and verify that the detail shows the committed entry. Set the source records in a separate test to confirm short labels and unusual punctuation are rendered as text.

## Label Press scenarios

Run `node scripts/label-press-browser.mjs`. Use keyboard and touch to apply and remove a label, check its toggle and current-label list, then undo. Switch the record through the public property and confirm that the previous record’s labels and undo state cannot leak across. Reduced motion may shorten the stamp effect but should not change the resulting IDs, announcement, or focus.

## Reference Ledger scenarios

Run `node scripts/reference-ledger-browser.mjs`. Choose another target and observe a preview without a change event or a changed saved link. Link, unlink, and undo using native controls, testing stable IDs and the announced state. In a narrow reduced-motion context, check that connecting records does not require horizontal page scrolling or following the decorative drawn line.

## Check presentation and assets

- Review a desktop layout and a 390 px-wide layout, noting viewport height and zoom. Check label wrapping, focus outlines, and page overflow before and after revealing content.
- Test with motion enabled and reduced. If the browser supports emulation, also test enlarged text or forced colors; label these as emulation.
- Open DevTools and verify script and image requests for each route. When a local build exists, serve its output directory separately so an asset missing from the build cannot pass because it exists in the repository root.
- Compare the same art and state in local and hosted examples. A completed deploy can still serve a different commit or cache an old asset. Check the destination's revision marker if configured, or obtain independent evidence of its source revision.
- Test the no-package route independently from the registry route if both are offered. See [Release verification](RELEASE.md).

## Record a reproducible result

Include the source revision or build identifier, route, browser and version, OS or device, viewport, reduced-motion setting, input method, expected behavior, and observed value or failure. Label a local manual run, an automated run, a hosted check, and a registry install separately. When recording touch emulation, state that it was emulated rather than implying device coverage.

For accessibility review criteria, use [Accessibility](ACCESSIBILITY.md). For a new contribution, see [Contributing](../CONTRIBUTING.md).


## Archive Selection Basket scenarios

After staging the site, use `node scripts/archive-selection-basket-browser.mjs`. The desktop run uses Space on native checkboxes, checks the accepted order and capacity explanation, and verifies remove, clear, and undo through named controls. Select at least two records before handing off. A user edit should emit one change; an explicit handoff should produce its own immutable snapshot without changing the basket or navigating.

At 390 CSS pixels, operate a checkbox through a touchscreen event with reduced motion enabled and confirm the accepted selection remains readable. Pass text that looks like markup through the host record API and confirm it is rendered as text. The browser check establishes behavior for the specified runner and viewport, not compatibility with every mobile browser or assistive technology.


## Citation Slip scenarios

Stage the gallery and run `node scripts/citation-slip-browser.mjs`. The desktop run changes the format with a keyboard, distinguishes a preview from a clipboard write, and compares what was copied with the visible value. It checks that text resembling markup stays a label, that a non-HTTP(S) URL does not create a citation target, and that programmatic record updates do not emit extra user events.

The 390 CSS px viewport test uses touch, reduced motion, and a deterministic clipboard rejection. The readonly citation remains selectable and no successful-copy event is emitted. This is evidence about the fallback flow, not a statement that all mobile operating systems expose the same copy menu.


## Shelf Date Span scenarios

Run `node scripts/shelf-date-span-browser.mjs` against a staged build. Start with the default archive window. Set the end equal to the start and confirm records on that boundary remain in the result. An input edit changes the draft and count, but does not emit an applied change. Try an inverted range and verify that it cannot overwrite the last valid result.

Brush across a different span and press Escape before releasing; the old draft must return. Brush again, release, and confirm nothing is applied until **Apply date span** is activated. Repeat the one-day case with touch at 390 CSS pixels and reduced motion. Unit tests should address leap days, invalid dates, time-zone-independent civil day conversion, duplicates in host records, and inclusive comparisons.


## Edition Proof scenarios

After building the staged gallery, use `node scripts/edition-proof-browser.mjs`. Compare a fixture with one unchanged field, one removed field, one addition, and fields that changed from or to empty text. The source arrays and compared rows must remain the same when filtering to changes. Assert that Before and After are column headers, and activate Next difference with the keyboard to verify focus reaches a changed field.

At 390 CSS px, use touch to toggle changes-only and verify the accepted state under reduced motion. A host-provided field containing angle brackets should remain literal text. The test covers field-level behavior, not document parsing or diffs inside paragraphs.


## Finding Aid Search scenarios

After staging the gallery, run `node scripts/finding-aid-search-browser.mjs`. Use a full title and an accent-insensitive query; then select a record type and verify the surviving results. A blank or empty-result state needs a readable explanation, not an inert blank region. Press Enter with focus on the search field and verify no record was opened. Activate a result by keyboard and verify the caller receives one record ID without a browser navigation.

Repeat with touch, reduced motion, and a narrow viewport. Supply a host label that looks like markup and verify it stays plain text. The local ranking tests cover a bounded catalog, not remote search quality for a production index.
