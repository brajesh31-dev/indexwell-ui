# Review Triage Tray

Route a proof or editorial check to Inbox, Needs work, or Cleared. The destination highlights while a record is in motion; it counts as a move only when you let go over another bin. A native move list and a reversible change history cover the same workflow without dragging.

## Contents

- [Try the docket demo](#try-the-docket-demo)
- [Add a tray](#add-a-tray)
- [Route records with pointer, touch, or keyboard](#route-records-with-pointer-touch-or-keyboard)
- [Read and store committed routing](#read-and-store-committed-routing)
- [Styling and boundaries](#styling-and-boundaries)

## Try the docket demo

Open the [Review Triage Tray demo](https://brajesh31-dev.github.io/indexwell-ui/components/review-triage-tray/demo.html). Pick up **Margin check** by its stamp and pull it toward **Needs work**. Let go over the bin, then restore it with **Undo last move**.

## Add a tray

[Download the standalone module](https://brajesh31-dev.github.io/indexwell-ui/components/review-triage-tray/index.js) or install from the verified package linked in the Indexwell gallery. The control has no framework, external stylesheet, or network dependency.

```html
<iw-review-triage-tray id="proof-tray"></iw-review-triage-tray>
<script type="module">
  import './review-triage-tray.js';

  const tray = document.querySelector('#proof-tray');
  tray.records = [{
    id: 'margin-a1',
    title: 'Margin check',
    subtitle: 'Field guide, folio A1',
    lane: 'inbox',
  }];

  tray.addEventListener('reviewtriagechange', ({ detail }) => {
    console.log(detail.id, detail.from, detail.to);
  });
</script>
```

## Route records with pointer, touch, or keyboard

| Intent | Input |
| --- | --- |
| Preview a transfer | Drag the stamp grip into another bin. The record and undo state remain unchanged during the preview. |
| Commit | Release the grip over another valid bin, or choose a new lane in its **Move [record]** select. |
| Move without dragging | Focus the native select. Enter or Space on the grip also focuses that select. |
| Cancel a drag | Escape, loss of pointer capture, or release outside the bins restores the original state. |
| Reverse a transfer | Activate **Undo last move**. One activation reverses one committed move. |

On narrow screens the bins stack vertically. Use the native select when a long queue puts the destination off screen. Touch scrolling works outside the stamp grip. Reduced motion removes the short landing animation without changing the hit areas or routing.

## Read and store committed routing

Assign up to 24 records with nonempty, unique `id` and `title`. Optional `subtitle` and `lane` fields default to empty and `inbox`; use `needs-work` or `cleared` for the other bins. An unknown lane defaults to Inbox when loading records. Read `records` or `value` for a defensive snapshot.

Use `move(id, lane)` and `undo()` for programmatic edits without an event. The component retains up to 20 committed moves; replacing `records` clears the local history. Its user-only `reviewtriagechange` event bubbles and composes with `action`, `source`, affected `id`, `from`, `to`, complete `records`, and `canUndo`. The component preserves the supplied record order inside bins.

## Styling and boundaries

The `lanes` part is available for layout integration. Define `--triage-paper`, `--triage-blue`, and `--triage-rust` to tint the paper face, ink, and routing emphasis. Keep visual state and focus distinguishable at reduced motion.

The tray does not persist or transmit routing, modify original files, or interpret record labels as HTML. Your application owns records, persistence, permissions, and collaboration.
