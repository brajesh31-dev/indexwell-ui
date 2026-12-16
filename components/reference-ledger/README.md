# Reference Ledger

Assign one reference to a source record. A dotted rule previews the proposed connection; a cobalt line with copper anchor dots confirms the pairing. Choose, inspect, and explicitly commit without drawing a wire between cards.

## Contents

- [Try the cross-reference ledger](#try-the-cross-reference-ledger)
- [Connect records](#connect-records)
- [Preview, link, unlink, or undo](#preview-link-unlink-or-undo)
- [Read committed reference state](#read-committed-reference-state)
- [Styling and boundaries](#styling-and-boundaries)

## Try the cross-reference ledger

Open the [Reference Ledger demo](https://brajesh31-dev.github.io/indexwell-ui/components/reference-ledger/demo.html). The coastal field guide starts linked to its route map. Choose **Photo credit sheet** as the candidate and confirm the replacement, or keep the map by selecting it again. **Undo last link** restores the preceding pairing.

## Connect records

[Download the standalone module](https://brajesh31-dev.github.io/indexwell-ui/components/reference-ledger/index.js) and serve it from your own page. Populate both record collections before assigning existing links.

```html
<iw-reference-ledger id="reference-desk"></iw-reference-ledger>
<script type="module">
  import './reference-ledger.js';

  const ledger = document.querySelector('#reference-desk');
  ledger.sources = [{ id: 'guide', title: 'Coastal field guide' }];
  ledger.targets = [{ id: 'map', title: 'Route map', subtitle: 'A–17–M' }];
  ledger.links = [{ sourceId: 'guide', targetId: 'map' }];

  ledger.addEventListener('referenceledgerchange', ({ detail }) => {
    console.log(detail.sourceId, detail.targetId, detail.previousTargetId);
  });
</script>
```

## Preview, link, unlink, or undo

| Intent | Input |
| --- | --- |
| Choose or inspect | Use the native **Source record** and **Reference target** selects. Choosing a candidate does not change the current links. |
| Add or replace | Activate **Link selected reference** after reading the preview. If a link exists for that source, it is replaced. |
| Remove | Activate **Unlink reference** to remove the selected source’s committed link. |
| Reverse one edit | Activate **Undo last link**. The affected source returns to view with its restored link. |

All controls accept native keyboard or touch activation; no drag target or custom combobox is required. The status announces committed updates, and **Current links** lists the committed pairings. Reduced motion suppresses the brief rule trace but preserves the confirmed rule and status.

## Read committed reference state

Supply up to 24 valid records in each collection. Records require a unique nonempty string ID and title, with an optional subtitle. A source can link to one target; a target can serve multiple sources. Invalid pairs are ignored, and the first valid pair for a source is retained on assignment. Changing the collections drops dangling links and clears undo history.

Read `value` for a fresh snapshot of `sources`, `targets`, `links`, `selectedSourceId`, `selectedTargetId`, and `canUndo`. User commits dispatch the composed, bubbling `referenceledgerchange` event with that snapshot plus `action` (`link`, `unlink`, or `undo`), `sourceId`, the resulting `targetId`, `previousTargetId`, and input `source`. Removed or absent targets are `null`. Programmatic `link(sourceId, targetId)`, `unlink(sourceId)`, and `undo()` act silently and report whether they changed state. Undo retains up to 20 edits; replacing the committed links also resets history.

## Styling and boundaries

Use the `source`, `target`, `connection`, and `links` parts to integrate the ledger. Set `--ref-paper`, `--ref-blue`, and `--ref-rust` to adapt the paper, line, and marker tones. Keep the preview label and dashed rule distinct from the committed line.

The component changes local relationships only. It does not navigate to a file, validate document permissions, transmit file metadata, or open a linked record. The host application owns persistence and access permissions.
