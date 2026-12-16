# Label Press

Apply controlled vocabulary labels to a selected editorial file. A press marks the action, while an explicit list shows the file's current labels. Undo reverses the last committed edit rather than guessing which mark to remove.

## Contents

- [Try the numbering bench](#try-the-numbering-bench)
- [Connect a selected file](#connect-a-selected-file)
- [Apply, remove, and undo](#apply-remove-and-undo)
- [Read committed label state](#read-committed-label-state)
- [Styling and boundaries](#styling-and-boundaries)

## Try the numbering bench

Open the [Label Press demo](https://brajesh31-dev.github.io/indexwell-ui/components/label-press/demo.html). The coastal field guide starts with **Layout checked**. Apply **Source verified**, look for it in the current file panel, then restore the previous set with **Undo last action**.

## Connect a selected file

[Download the standalone module](https://brajesh31-dev.github.io/indexwell-ui/components/label-press/index.js) and serve it from your own page. Set the record before its initial active labels.

```html
<iw-label-press id="file-labels"></iw-label-press>
<script type="module">
  import './label-press.js';

  const press = document.querySelector('#file-labels');
  press.record = { id: 'field-guide', title: 'Coastal field guide' };
  press.labels = [
    { id: 'layout', title: 'Layout checked' },
    { id: 'source', title: 'Source verified', description: 'Attribution reviewed.' },
  ];
  press.activeLabelIds = ['layout'];

  press.addEventListener('labelpresschange', ({ detail }) => {
    console.log(detail.action, detail.id, detail.activeLabelIds);
  });
</script>
```

## Apply, remove, and undo

| Intent | Input |
| --- | --- |
| Apply an available label | Click or tap its numbered button, or press Enter or Space when focused. |
| Remove an applied label | Press the same label button. Its pressed state and the current labels both update. |
| Undo the latest edit | Activate **Undo last action**. One activation reverses one commit, without shifting button focus. |
| Review the file's current labels | Read the labeled current-file region and its list. A polite status describes committed actions. |

There is no drag gesture. The stamp descends and rebounds once per user edit. Reduced motion skips the press animation while preserving the impression, status, and state update. A new press cancels any previous animation instead of stacking effects.

## Read committed label state

Each vocabulary entry has a nonempty unique string ID and title, with an optional description. The component accepts up to 24 labels and preserves vocabulary order. Unknown or duplicate active IDs are ignored. Setting a different record ID clears the prior file's tags and history; set its active labels afterward.

The fresh `value` getter exposes `record`, `labels`, `activeLabelIds`, and `canUndo`. **Apply**, **Remove**, and **Undo** dispatch a composed, bubbling `labelpresschange` event with the snapshot plus `action`, `id`, `source`, and the resulting `active` state of the affected label. Programmatic `toggleLabel(id)` or `undo()` works without a user event; the methods return whether state changed. The component retains up to 20 prior edits and resets history when the vocabulary or active IDs are replaced.

## Styling and boundaries

Use the `vocabulary`, `record`, and `impression` parts for visual integration. Set `--label-paper`, `--label-blue`, `--label-ink`, and `--label-rust` to tint the workspace without removing visible focus or pressed indicators.

The press manages local labels for a selected file reference only. It does not open or modify files, make network requests, store records, or interpret metadata as markup.
