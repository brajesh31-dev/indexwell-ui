<div align="center">

# Indexwell UI

**Find the right document without losing your place.**

<img src="art/indexwell-banner.svg" width="850" alt="Three ruled archive cards and indigo lettering on a chalk-blue desk">

[![Quality](https://github.com/brajesh31-dev/indexwell-ui/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/brajesh31-dev/indexwell-ui/actions/workflows/quality.yml)
[![Pages](https://github.com/brajesh31-dev/indexwell-ui/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/brajesh31-dev/indexwell-ui/actions/workflows/pages.yml)

</div>

Indexwell is a collection of independent Web Components for a working archive. It covers the small decisions that happen between opening and reviewing a file: find the right record, inspect a revision, route a review, label or link a document, collect a shortlist, and format a citation.

[Open the live gallery](https://brajesh31-dev.github.io/indexwell-ui/) · [Browse releases](https://github.com/brajesh31-dev/indexwell-ui/releases) · [Ask a question](https://github.com/brajesh31-dev/indexwell-ui/discussions)

Each control can be used by itself. Examples and illustration files stay with the gallery; your production bundle only needs the component module. No component reads your filesystem, sends documents to a server, or installs a runtime dependency.

## Contents

- [📂 Explore the controls](#explore-the-controls)
- [🗂️ Put the controls to work](#put-the-controls-to-work)
- [🧩 Compose a date filter and shortlist](docs/INTEGRATION.md)
- [⚡ Run the gallery](#run-the-gallery)
- [🔌 Use a standalone module](#use-a-standalone-module)
- [⌨️ Learn the interaction](#learn-the-interaction)
- [📦 Choose a distribution route](#choose-a-distribution-route)
- [🧪 Verify a change](#verify-a-change)
- [📚 Documentation and support](#documentation-and-support)
- [⚖️ License](#license)

## Explore the controls

| Control | What it does | Start here |
| --- | --- | --- |
| Folder Index Rail | Reveal and browse a small, named file group. Read one record without closing the index or moving away from the working set. | [Standalone demo](components/folder-index-rail/demo.html) · [Component API](components/folder-index-rail/README.md) |
| Review Triage Tray | Move a document across review stages and undo a mistaken move without losing its identity. | [Triage demo](components/review-triage-tray/demo.html) · [Component API](components/review-triage-tray/README.md) |
| Revision Spine | Preview chronological revisions, then commit one stable selection and read what changed. | [Revision demo](components/revision-spine/demo.html) · [Component API](components/revision-spine/README.md) |
| Label Press | Apply and remove controlled vocabulary labels on one record, with a readable current-label list and undo. | [Label demo](components/label-press/demo.html) · [Component API](components/label-press/README.md) |
| Reference Ledger | Preview a relationship between two records, link them intentionally, and undo or unlink. | [Reference demo](components/reference-ledger/demo.html) · [Component API](components/reference-ledger/README.md) |
| Archive Selection Basket | Collect an ordered shortlist with a visible limit, undo edits, and hand it off explicitly. | [Basket demo](components/archive-selection-basket/demo.html) · [Component API](components/archive-selection-basket/README.md) |
| Citation Slip | Format a stable reference for a note or catalog entry, with explicit clipboard copy and a manual fallback. | [Citation demo](components/citation-slip/demo.html) · [Component API](components/citation-slip/README.md) |
| Shelf Date Span | Preview and apply an inclusive date range, by calendar brush or native date fields. | [Date span demo](components/shelf-date-span/demo.html) · [Component API](components/shelf-date-span/README.md) |
| Edition Proof | Compare two editions field by field, filter to changes, and navigate differences by keyboard. | [Edition comparison demo](components/edition-proof/demo.html) · [Component API](components/edition-proof/README.md) |
| Finding Aid Search | Search a compact local catalog, narrow by type, and hand a stable chosen ID to the host. | [Finding aid demo](components/finding-aid-search/demo.html) · [Component API](components/finding-aid-search/README.md) |

These are compact controls for selected collections and single records. Use a searchable table or virtualized list for hundreds of files, then hand a focused subset to Indexwell. If your workflow needs shared state or real document access, put those concerns in your host application rather than assuming the demo implements them.

## Put the controls to work

| Workflow | Start with | Add when needed |
| --- | --- | --- |
| Locate a document across a local catalog | Finding Aid Search to match a title or reference | Folder Index Rail for an already known working group |
| Review the latest press proof | Folder Index Rail to identify it by metadata | Revision Spine to inspect one prior revision without changing the document |
| Audit a revised archival record | Edition Proof to compare old and new fields | Revision Spine when you need to browse several earlier editions instead |
| Prepare material for an editorial check | Review Triage Tray to record a proposed review destination | Label Press to apply a controlled vocabulary and Reference Ledger to link supporting material |
| Review material from a period | Shelf Date Span to preview and apply an inclusive window | Archive Selection Basket to collect a smaller working set from the results |
| Gather records for an export step | Archive Selection Basket to build and hand off a bounded, ordered list | Citation Slip to format a standalone source reference; the host still owns export and permissions |

```mermaid
flowchart LR
  Records["Host-supplied records and access rules"] --> Control["One Indexwell component"]
  Control --> State["Readable preview and selected state"]
  User["Explicit user action"] --> Control
  Control --> Event["Documented DOM event"]
  Event --> Host["Host chooses whether to persist, route, or export"]
```

Keep stable IDs in your application. Send user-visible titles as metadata and use the accepted action event as the integration point. Do not infer saved state from a paper animation, and do not grant access to a document solely because a component renders its name.

Try [the two-control example](https://brajesh31-dev.github.io/indexwell-ui/examples/compose/) or read the [integration guide](docs/INTEGRATION.md) for a realistic date-to-shortlist workflow. See the [privacy guide](docs/PRIVACY.md) before passing confidential data or listening for clipboard and handoff events.

## Run the gallery

Use the Node version in `.node-version`. The only development dependency is the browser test runner; the component itself has no runtime dependencies.

```sh
npm ci --ignore-scripts
npm run serve
```

Open `http://127.0.0.1:4177/` and choose **Open the live demo**. Open the folder, choose Press proof, and compare the selected card with its detail panel. Turn off motion in the browser or operating system and repeat the task: the result stays the same even when the reveal is immediate. Serve over HTTP, not `file:`, so the module loads consistently.

## Use a standalone module

Save [the component module](components/folder-index-rail/index.js), serve it alongside your application, and import it once. This minimal example uses your own metadata instead of the demo records:

```html
<script type="module">
  import "./folder-index-rail.js";
  const folder = document.querySelector("iw-folder-index-rail");
  folder.files = [
    {
      id: "press-proof",
      title: "Press proof",
      subtitle: "Second edition",
      format: "PDF",
      revision: "02",
      description: "Approved color separation for the field guide.",
      checks: ["Registration checked"],
      kind: "proof"
    }
  ];
  folder.addEventListener("folderindexchange", ({ detail }) => {
    if (detail.action === "select") console.log(detail.selectedId);
  });
</script>
<iw-folder-index-rail></iw-folder-index-rail>
```

The demo art is optional and separate from publishing packages. The public event describes a user decision, not every intermediate frame. Persist your own stable identifiers and permission checks outside the component.

## Learn the interaction

| Task | Input |
| --- | --- |
| Reveal the document index | Activate Open folder with a click, tap, Enter, or Space. |
| Move focus across the visible documents | Use arrow keys or Home and End while a file is focused. |
| Show a document's record | Activate its card. Focus and selection are separate. |
| Return to the closed folder | Use Close folder or Escape, then continue from the folder toggle. |
| Work without animation | Enable reduced motion. File labels, focus and selection are retained. |

## Choose a distribution route

| Need | Route |
| --- | --- |
| Try a component | Use the locally served gallery or the GitHub Pages gallery after deployment is verified. |
| Use it without a package manager | Download the standalone module from its gallery card. |
| Pin a package version | Use the documented scoped GitHub Packages command only after its corresponding release is verified. |
| Install without registry setup | Use the checksummed GitHub Release archive once it is listed; install it with `npm install ./archive.tgz`. |
| Start a new archive-themed project | [Use the repository template](https://github.com/brajesh31-dev/indexwell-ui/generate) or download the [checksummed starter ZIP](https://github.com/brajesh31-dev/indexwell-ui/releases/tag/template-v1.0.0). Follow the [starter guide](TEMPLATE.md). The root workspace is not an umbrella package. |

The verified [Folder Index Rail v1.0.0 release](https://github.com/brajesh31-dev/indexwell-ui/releases/tag/folder-index-rail-v1.0.0) includes the installable archive and its SHA-256 checksum. For GitHub Packages, configure the scope and authenticate using your own GitHub Packages credentials; do not commit them to the repository.

```ini
@brajesh31-dev:registry=https://npm.pkg.github.com
```

```sh
npm install @brajesh31-dev/folder-index-rail@1.0.0
npm install @brajesh31-dev/review-triage-tray@1.0.0
npm install @brajesh31-dev/revision-spine@1.0.0
npm install @brajesh31-dev/label-press@1.0.0
npm install @brajesh31-dev/reference-ledger@1.0.0
npm install @brajesh31-dev/archive-selection-basket@1.0.0
npm install @brajesh31-dev/citation-slip@1.0.0
npm install @brajesh31-dev/shelf-date-span@1.0.0
npm install @brajesh31-dev/edition-proof@1.0.0
npm install @brajesh31-dev/finding-aid-search@1.0.0
```

A checksum and installable tarball are available for every released component: [Folder Index Rail](https://github.com/brajesh31-dev/indexwell-ui/releases/tag/folder-index-rail-v1.0.0), [Review Triage Tray](https://github.com/brajesh31-dev/indexwell-ui/releases/tag/review-triage-tray-v1.0.0), [Revision Spine](https://github.com/brajesh31-dev/indexwell-ui/releases/tag/revision-spine-v1.0.0), [Label Press](https://github.com/brajesh31-dev/indexwell-ui/releases/tag/label-press-v1.0.0), [Reference Ledger](https://github.com/brajesh31-dev/indexwell-ui/releases/tag/reference-ledger-v1.0.0), [Archive Selection Basket](https://github.com/brajesh31-dev/indexwell-ui/releases/tag/archive-selection-basket-v1.0.0), [Citation Slip](https://github.com/brajesh31-dev/indexwell-ui/releases/tag/citation-slip-v1.0.0), [Shelf Date Span](https://github.com/brajesh31-dev/indexwell-ui/releases/tag/shelf-date-span-v1.0.0), [Edition Proof](https://github.com/brajesh31-dev/indexwell-ui/releases/tag/edition-proof-v1.0.0), and [Finding Aid Search](https://github.com/brajesh31-dev/indexwell-ui/releases/tag/finding-aid-search-v1.0.0).

Public npm is a separate channel and is not published by this project's workflows.

## Verify a change

```sh
npm test
npx --no-install playwright install chromium
npm run build
npm run test:browser
```

Check the folder with mouse, keyboard and a narrow emulated-touch viewport. Confirm the document index never traps focus when folded, the card selection selects the exact record, and its text stays text. The [testing guide](docs/TESTING.md) explains how to distinguish local evidence from exact hosted release evidence.

## Documentation and support

| Looking for | Start here |
| --- | --- |
| Runtime and document-state boundaries | [Architecture](docs/ARCHITECTURE.md) |
| Focus, reachability, and reduced motion | [Accessibility](docs/ACCESSIBILITY.md) |
| Measured loading and tested browsers | [Performance](docs/PERFORMANCE.md) · [Browser support](docs/BROWSER_SUPPORT.md) |
| Browser verification and packaging | [Testing](docs/TESTING.md) · [Release](docs/RELEASE.md) |
| Contribution workflow and behavior | [Contributing](CONTRIBUTING.md) · [Code of Conduct](CODE_OF_CONDUCT.md) |
| Support or private reporting | [Support](SUPPORT.md) · [Security](SECURITY.md) |
| Maintainer and distribution decisions | [Maintainers](MAINTAINERS.md) · [Changelog](CHANGELOG.md) |

## License

The original Indexwell source and exercises are distributed under the [MIT License](LICENSE) by [Brajesh Kumar](https://github.com/brajesh31-dev) (`brajesh31`, `brajesh31-dev`). Demo files are original test content, not a permission to redistribute private documents or assets supplied by an application.
