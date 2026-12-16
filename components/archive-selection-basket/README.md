# Archive Selection Basket

Make a temporary review shortlist without modifying source documents. Check records in the intended opening order, review the numbered slips, and explicitly hand off the selection. The basket never uploads, opens, or serializes files by itself.

## Contents

- [Try the archive sorting station](#try-the-archive-sorting-station)
- [Add a basket to a page](#add-a-basket-to-a-page)
- [Select, remove, clear, or undo](#select-remove-clear-or-undo)
- [Connect the handoff](#connect-the-handoff)
- [State, capacity, and styling](#state-capacity-and-styling)

## Try the archive sorting station

Open the [Archive Selection Basket demo](https://brajesh31-dev.github.io/indexwell-ui/components/archive-selection-basket/demo.html). Add the press sheet and route map in either order. At three records, the capacity notice explains why another check cannot be accepted. The handoff button prints only a local demo receipt.

## Add a basket to a page

[Download the standalone module](https://brajesh31-dev.github.io/indexwell-ui/components/archive-selection-basket/index.js), serve it from your project, and supply stable document references rather than file bodies.

```html
<iw-archive-selection-basket id="review" capacity="3"></iw-archive-selection-basket>
<script type="module">
  import './archive-selection-basket.js';

  const basket = document.querySelector('#review');
  basket.records = [
    { id: 'index', title: 'Coastal index', subtitle: 'Navigation and folios' },
    { id: 'map', title: 'Route map', subtitle: 'Contour and trailhead lines' },
  ];
  basket.selectedIds = ['index'];
</script>
```

## Select, remove, clear, or undo

| Intent | Input |
| --- | --- |
| Add a record | Check its named checkbox. Each accepted record receives the next position in the basket. |
| Remove one record | Uncheck it or press its named **Remove [document]** button. The latter returns focus to its checkbox. |
| Start again | Activate **Clear selection**. |
| Reverse the last edit | Activate **Undo last selection**. The exact preceding order is restored, including after clear. |
| Hand off the ordered selection | Activate **Hand off selection**. The basket remains unchanged. |

Checkboxes, remove buttons, and actions work with mouse, keyboard, or touch. A rejected addition leaves the checkbox unchecked and announces the capacity reason. Reduced motion suppresses the short entering-slip settle without removing the selected count or committed status.

## Connect the handoff

Monitor selections with the bubbling, composed `archiveselectionchange` event. An accepted user edit includes `action` (`add`, `remove`, `clear`, or `undo`), an affected `id` (or `null`), and the input `source`. Checkboxes report `form`; explicit action buttons distinguish keyboard, touch, and other button activation.

The separate bubbling, composed `archiveselectionhandoff` event fires only when the user activates handoff with a nonempty basket. Both events carry frozen copies of `records`, `selectedIds`, `selectedRecords`, `capacity`, and `canUndo`. Handoff is a request, not an export or delivery receipt. In the host app, resolve the IDs against an authorized source, verify that the user can access each record, and use the ordered snapshot to prepare the review view or a separately confirmed export.

```js
basket.addEventListener('archiveselectionhandoff', ({ detail }) => {
  openReviewPanel(detail.selectedIds);
});
```

## State, capacity, and styling

Set up to 24 records with unique nonempty IDs and titles. Optional subtitles are plain text. The `capacity` attribute and property support whole capacities from 1 to 24 and default to 6. Selected IDs stay in insertion order. Unknown or repeated IDs are ignored, and reducing capacity preserves the earliest accepted IDs. Replacing records, capacity, or selected IDs resets local history. Ordinary programmatic assignments emit no events. The `value` getter returns fresh mutable copies for inspection; the event payloads are immutable.

The `catalog` and `basket` parts are available for integration. Set `--basket-sheet`, `--basket-tray`, and `--basket-blue` to adapt the paper and tray. Preserve a visible focus indicator, a clear capacity notice, and distinct selected and available documents.
