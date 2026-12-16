# Indexwell architecture

Indexwell UI is a light archival interface: controls should reveal filing structure and help users keep their place, not add motion for its own sake. The first control, Folder Index Rail, is the reference for how the repository separates interaction, demo content, and distribution.

## Contents

- [Repository layers](#repository-layers)
- [Interaction state and readout](#interaction-state-and-readout)
- [Boundaries between host and component](#boundaries-between-host-and-component)
- [Design a new interaction](#design-a-new-interaction)
- [Build and distribution boundary](#build-and-distribution-boundary)
- [Review routing uses committed records](#review-routing-uses-committed-records)
- [Revision history is read-only](#revision-history-is-read-only)
- [Labels belong to a stable record](#labels-belong-to-a-stable-record)
- [Reference previews are not saved links](#reference-previews-are-not-saved-links)
- [Shortlist edits are separate from handoff](#shortlist-edits-are-separate-from-handoff)
- [Citation formatting and copying are separate](#citation-formatting-and-copying-are-separate)
- [Date previews do not apply filters](#date-previews-do-not-apply-filters)
- [Edition comparisons leave source records intact](#edition-comparisons-leave-source-records-intact)
- [Search and opening a result are distinct](#search-and-opening-a-result-are-distinct)

## Repository layers

| Layer | Source boundary | Responsibility |
| --- | --- | --- |
| Component | `components/folder-index-rail/`, `components/review-triage-tray/` | Custom element behavior, semantics, styles, and independently usable entry point |
| Demo | Component-local example and assets | Folder names, illustrations, and a useful example of how a host reacts to selection |
| Gallery | Repository entry page | Discover the control, read its purpose, and open its standalone example |
| Tools and documentation | Repository root and `docs/` | Verify the source, explain the integration, and prepare reproducible distribution |

The gallery is a consumer, not a runtime dependency. A component should not import gallery styles, another demo, or images reserved for presentation. Keep an illustration that only explains the gallery out of the runtime package. Use a distinct example for each control so their interactions can be evaluated independently.

## Interaction state and readout

The first module registers `<iw-folder-index-rail>`. It uses an open Shadow DOM with native controls. No font, artwork request, or external runtime is required by the element itself: the small document-type motifs are inline SVG renditions, and the host passes document metadata as values.

```mermaid
flowchart LR
  H["Host: files / open / selectedId"] --> V["Committed value"]
  I["User activation"] --> V
  K["Arrow / Home / End"] --> F["Move roving focus only"]
  V --> A["Open state, pressed state, detail"]
  I -->|"Real open / close / select"| C["folderindexchange"]
  C --> D["Optional host readout"]
  V --> P["Paper reveal in CSS"]
  P -. "Not the commit boundary" .-> D
```

`files` takes an array and discards entries without a usable unique ID and title. It limits the active set to 24 entries, normalizes the `brief`, `proof`, and `notes` diagrams, and copies the records and check lists exposed back to a host. `open` controls visibility, `selectedId` points to a valid record or is `null`, and `value` returns a fresh snapshot. Closing hides detail without changing the stored selection; replacing records invalidates a selection whose ID disappeared.

Focus and the accepted selection are separate. Arrows and Home/End move roving focus; activate a focused card to inspect it. The user-driven `folderindexchange` signal carries `action` (open, close, or select), `source`, and the committed snapshot. Updating properties from code is not itself a user event. A repeated selection of the same ID does not emit a fresh change.

Use an optional host readout to expose the committed action, not the position of a transitioning card. Render user-provided labels and metadata as text. The host should neither duplicate the built-in announcement nor inspect private DOM or animation properties to infer a selection.

## Boundaries between host and component

- **The host supplies meaning.** Use concise folder labels, meaningful destinations, and a stable initial selection where supported. The surrounding page decides what a selection opens.
- **The component supplies an interaction contract.** Document accepted values, how invalid input is handled, and whether programmatic updates are distinct from user-committed updates. Avoid firing another public change in response to a host echo.
- **The demo supplies evidence.** Use the actual module and normal browser input. Show the accepted result without requiring a user to read developer tools.
- **The integration supplies persistence.** Do not assume an interaction stores user data, changes URLs, or submits content unless the implementation explicitly provides that behavior.

## Design a new interaction

Begin with an existing navigation or inspection task and write its normal, keyboard-only, and canceled paths before tuning motion. Choose an independent light palette with however many accents the work requires; each color should have a meaningful role. Keep labels, outlines, grouping, and state readable without relying on hue. Use reduced-motion presentation that preserves results and visible focus.

A new control needs its own example, documented public surface, and an automated or reproducible behavioral check. Reuse system conventions such as focus visibility and status language; do not recycle the same demo art or interaction under a different name. See [Accessibility](ACCESSIBILITY.md) for testable expectations.

## Build and distribution boundary

Test the browser artifact from a local HTTP server before testing the hosted copy. If an installer or registry package is introduced, verify its independently imported runtime, declarations if supplied, usage instructions, and license from the actual archive. Do not infer that a gallery deployment publishes a registry package. The [release guide](RELEASE.md) describes the separate evidence required for each channel.


## Review routing uses committed records

The tray's lane lists describe one defensive collection of stable record IDs. A paper-drag preview describes the possible destination but does not itself move a record, notify the host, or persist a new value. A valid drop or native move emits one user change with the original and destination lane. An undo restores the previous lane without replacing the record's identity. The host application owns persistence, permission checks, and conflict resolution for multi-user review.


## Revision history is read-only

Revision Spine renders host-supplied revisions in chronological order. The displayed preview may follow a pointer before a committed change, but the selected ID in the public snapshot is stable until release. A host can use the change event to load a document or update a URL. The element does not write document contents, restore past versions on a server, or reorder its source data. Supply safe text metadata and apply the host's permissions when loading past revisions.


## Labels belong to a stable record

Label Press keeps the label vocabulary separate from applied label IDs. A change identifies the current record and the affected label; it does not update another record or call a backend. Switching to a different record clears the old selection and local undo history, so saved labels should be supplied by the host for the newly opened record. Use the stable IDs for storage, not the visible labels.


## Reference previews are not saved links

Reference Ledger distinguishes the selected source and target from the committed relation map. Pairing resolves stable IDs against the current reference vocabulary. Explicit Link or Unlink commits to that map. Undo restores the prior relation, not a duplicate record. This UI does not download referenced documents or resolve authorization; the host owns access, persistence, and updates from other reviewers.


## Shortlist edits are separate from handoff

Archive Selection Basket maintains an insertion-ordered list of stable record IDs. Removing a record frees a slot; undo restores the previous local selection. Capacity constrains the number of records in the basket, not permissions or the size of an eventual export.

```mermaid
flowchart LR
  Input["Native checkbox / remove / clear"] --> Limit["Validate current IDs and capacity"]
  Limit -->|accepted edit| Draft["Local shortlist"]
  Limit -->|no slot available| Explanation["Visible capacity explanation"]
  Draft --> Status["Count and current order"]
  Draft --> Change["archiveselectionchange"]
  User["Explicit Hand off selection"] --> Snapshot["Snapshot selected IDs in order"]
  Draft --> Snapshot
  Snapshot --> Host["archiveselectionhandoff: host decides next step"]
```

A handoff never uploads, downloads, or authorizes access on its own. A host that exports files should resolve the supplied IDs against its own current permissions and document inventory, and report any records that were removed or became unavailable.


## Citation formatting and copying are separate

Citation Slip accepts host-supplied bibliographic metadata. Its three output formats produce plain text, not executable markup or a network request. Optional URLs must be HTTP or HTTPS; when a record lacks a usable URL, the format cannot create a link target from it. The supported formats are project conventions, not formal APA, Chicago, or MLA compliance.

```mermaid
flowchart LR
  Record["Host record metadata"] --> Normalize["Normalize fields and optional HTTP(S) URL"]
  Format["Native format selection"] --> Text["Format the current reference as text"]
  Normalize --> Text
  Text --> Preview["Readonly, selectable preview"]
  Copy["Explicit Copy citation"] --> Clipboard{"Clipboard accepted?"}
  Preview --> Clipboard
  Clipboard -->|Yes| Receipt["Copy success for the captured text"]
  Clipboard -->|No| Manual["Select text and explain manual copy"]
```

Changing a format is not a copy operation. A host may use `citationslipformatchange` to update surrounding UI and `citationslipcopy` to reflect a successful copy, but should not automatically send citation text to a backend. A manual selection remains usable even if the clipboard is inaccessible and is not reported as a successful copy.


## Date previews do not apply filters

Shelf Date Span compares validated civil dates, not timestamps. A record dated on either boundary is included. Convert timestamps into the host application's intended calendar and time zone before passing them to the component; do not turn a local date into UTC midnight and assume that neighboring time zones will display the same day.

```mermaid
flowchart LR
  Brush["Captured pointer brush"] --> Draft["Provisional date window"]
  Fields["Native start and end fields"] --> Draft
  Brush -->|Escape / cancel| Restore["Restore the previous draft"]
  Draft --> Preview["Preview count and matching records"]
  Draft --> Apply["Explicit Apply"]
  Apply --> Valid{"Usable inclusive range?"}
  Valid -->|Yes| Committed["Committed dates and accepted results"]
  Valid -->|No| Error["Keep prior applied range; explain the invalid input"]
```

A dashboard should update its own results when it receives `shelfdatespanchange`, not on every pointer move. Keep pagination, record permissions, storage and network requests in the host. Use the component for a compact working set, not as a query engine for an entire archive.


## Edition comparisons leave source records intact

Edition Proof aligns two ordered sets of fields by stable ID. A missing field remains distinct from a present empty string. A renamed or differently ordered entry cannot be reliably aligned by its label or position; use the same stable ID on both sides when it represents the same field. This is a field comparison, not a document merge tool or a word-by-word text diff.

```mermaid
flowchart LR
  Old["Before fields"] --> Align["Align by field ID"]
  New["After fields"] --> Align
  Align --> Status["Added / removed / changed / unchanged"]
  Status --> Table["Accessible comparison table"]
  Filter["Show changes only"] --> Table
  Next["Next difference"] --> Focus["Move focus to a changed row"]
```

Filtering constrains the visible rows without rewriting the source arrays, changing field values, or equating absence with blank text. The host decides which editions can be viewed and how to persist any later correction, with its own edit and conflict rules.


## Search and opening a result are distinct

Finding Aid Search ranks a small catalog supplied by the host. It normalizes matching text, tries title matches ahead of metadata-only matches, and keeps a stable order for ties. The original labels are retained for display. A native archive-type facet filters the working set before rendering it.

```mermaid
flowchart LR
  Query["Native search field"] --> Match["Filter and rank local records"]
  Facet["Native record-type facet"] --> Match
  Host["Host-supplied archive metadata"] --> Match
  Match --> Display["Result list and visible count"]
  Display -->|Explicit result activation| Choose["findingaidselect with stable record ID"]
  Choose --> Destination["Host resolves access and where to open"]
```

Typing and filtering never open a record, navigate the browser, or request a search endpoint. The host can accept the ID and open a route, reveal an inspector, or do nothing. Only supply records the visitor can read. A bounded local search is not a substitute for permissions, a server-side search index, or paging on a large collection.
