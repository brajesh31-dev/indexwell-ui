# Test Indexwell

Use the standalone Folder Index Rail demo to verify what a visitor can do. A successful static build or attractive screenshot is not evidence that keyboard or touch navigation works.

## Contents

- [Preview from a local checkout](#preview-from-a-local-checkout)
- [Test the interaction contract](#test-the-interaction-contract)
- [Check presentation and assets](#check-presentation-and-assets)
- [Record a reproducible result](#record-a-reproducible-result)

## Preview from a local checkout

With Node 22 or newer, run the built-in loopback server from the repository root. This server does not need the development dependencies or a hosted service:

```sh
npm run serve
```

Open `http://127.0.0.1:4177/`, then follow the gallery's Folder Index Rail demo link. Set `PORT` to use a different port and stop the server with Ctrl+C. Use HTTP rather than a `file:` URL so browser modules load as they do in deployment. To test the staged output rather than the source tree, run `npm run build` and then `npm run serve -- dist`.

Use `npm test` for the Node tests. For the Playwright Chromium suite, install the locked development tooling with `npm ci --ignore-scripts`, install Chromium with `npx --no-install playwright install chromium`, and run `npm run test:browser`. A previously installed runner and browser binary can be used offline. If dependencies or the browser are missing while offline, use manual browser testing and report which checks actually ran.

## Test the interaction contract

| Check | Procedure | Pass condition |
| --- | --- | --- |
| Initial render | Open the demo in a fresh context and inspect the first folder. Reload. | The rail and any initial selection agree with the example content; no missing local assets or page errors. |
| Committed selection | Select one folder and then another. Read the result and inspect the documented change signal. | The correct accepted state appears once per real change, in the same order. |
| Navigation without activation | Open with the keyboard, move focus using arrows or Home/End, and inspect the selected ID before activating. | Roving focus changes without changing `selectedId` or emitting a select event. |
| Keyboard and dismissal | Open with Space or Enter, activate a focused file, then press Escape. Repeat navigation with Shift+Tab. | Focus is visible; Escape publishes the close and restores focus to **Open folder**. |
| Touch | Try a selection and a neighboring page scroll in a narrow viewport. Interrupt a gesture if applicable. | Wanted input selects or scrolls accurately, and interrupted input does not publish a selection. |
| Reduced motion | Repeat normal activation and keyboard operations with the system or browser preference enabled. | The visible presentation can differ, but focus, accepted state, and output stay equivalent. |
| Repeated changes | Activate different folders rapidly and click the current selection again. | No stale readout or transition result overrides the last accepted action; no duplicate changes for a no-op. |

When automating a check, drive it through buttons, links, key presses, and real browser pointer paths rather than assigning internal state. Assert the actual selected state and emitted values independently of timing. Prefer waiting for a documented stable result over inserting an arbitrary delay. Use a geometry check when a layout requirement cannot be tested with an accessible name or value.

## Check presentation and assets

- Review a desktop layout and a 390 px-wide layout, noting viewport height and zoom. Check label wrapping, focus outlines, and page overflow before and after revealing content.
- Test with motion enabled and reduced. If the browser supports emulation, also test enlarged text or forced colors; label these as emulation.
- Open DevTools and verify script and image requests for each route. When a local build exists, serve its output directory separately so an asset missing from the build cannot pass because it exists in the repository root.
- Compare the same art and state in local and hosted examples. A completed deploy can still serve a different commit or cache an old asset. Check the destination's revision marker if configured, or obtain independent evidence of its source revision.
- Test the no-package route independently from the registry route if both are offered. See [Release verification](RELEASE.md).

## Record a reproducible result

Include the source revision or build identifier, route, browser and version, OS or device, viewport, reduced-motion setting, input method, expected behavior, and observed value or failure. Label a local manual run, an automated run, a hosted check, and a registry install separately. When recording touch emulation, state that it was emulated rather than implying device coverage.

For accessibility review criteria, use [Accessibility](ACCESSIBILITY.md). For a new contribution, see [Contributing](../CONTRIBUTING.md).
