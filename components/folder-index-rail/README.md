# Folder Index Rail

Open a working folder and choose one of its file cards. The pocket pitches back and numbered dividers rise into view. Selection brings the matching file forward and opens its metadata in the detail pane without navigating away.

## Contents

- [Try the field-guide folder](#try-the-field-guide-folder)
- [Use the standalone component](#use-the-standalone-component)
- [Choose a file with keyboard, touch, or mouse](#choose-a-file-with-keyboard-touch-or-mouse)
- [Own the folder state](#own-the-folder-state)
- [Styling and boundaries](#styling-and-boundaries)

## Try the field-guide folder

Open the [live Folder Index Rail demo](https://brajesh31-dev.github.io/indexwell-ui/components/folder-index-rail/demo.html). Choose **Press proof** to see its second-revision registration note. Close the folder or press Escape. Reopening keeps the previous selection.

## Use the standalone component

Download the [standalone JavaScript](https://brajesh31-dev.github.io/indexwell-ui/components/folder-index-rail/index.js) and serve it from your own site. The control does not need a framework and does not fetch assets or files.

```html
<iw-folder-index-rail label="Print review"></iw-folder-index-rail>
<script type="module">
  import './folder-index-rail.js';

  const rail = document.querySelector('iw-folder-index-rail');
  rail.files = [{
    id: 'winter-proof',
    title: 'Winter proof',
    subtitle: 'Color separation',
    format: 'PDF · 3 pages',
    revision: 'Revision 02',
    description: 'Registration notes for the second impression.',
    checks: ['Color bar reviewed', 'Editor sign-off pending'],
    kind: 'proof',
  }];
  rail.addEventListener('folderindexchange', event => {
    const { action, selectedId } = event.detail;
    console.log(action, selectedId);
  });
</script>
```

## Choose a file with keyboard, touch, or mouse

| Task | Controls |
| --- | --- |
| Reveal documents | Activate **Open folder** with touch, click, Enter or Space. Keyboard activation focuses the first or previously active file. |
| Browse the index | Arrow keys wrap between file cards; Home and End jump to either end. Tab follows the active card rather than stopping on every card. |
| Show one document's details | Tap, click, or press Enter or Space on its file card. |
| Jump in a long file index | Open the native **Jump to file** list when more than three items are present. The rail can scroll horizontally. |
| Close and return focus | Use **Close folder** or Escape from inside the component. Focus returns to the folder toggle. |

Closed file cards are inert. Reduced motion removes the opening and closing transitions while preserving the same state, accessible labels, and content.

## Own the folder state

Set the boolean `open` property, or use the matching HTML attribute. The `files` property accepts up to 24 records with stable nonempty `id` and `title`; additional fields are optional. Duplicate IDs are ignored after their first occurrence. The supported `kind` values are `brief`, `proof`, and `notes`. They choose decorative artwork rather than opening or validating a file format.

Read or assign `selectedId`; assign an unknown value or `null` to clear the active document. The `value` snapshot includes `open`, `selectedId`, and cloned `files`. Each user state change emits a composed, bubbling `folderindexchange` event with that snapshot plus the `action` and `source`. Programmatic changes and selecting the already active file emit no user-change event.

## Styling and boundaries

The `tray`, `pocket`, and `detail` parts allow integration styling. To tint the surfaces, define `--index-paper`, `--index-ice`, `--index-indigo`, and `--index-rust` on the element. Preserve the contrast between the control, focus outline, and selected file.

Each valid record supplies plain-text metadata; no pasted HTML is interpreted. The method does not upload, open, modify, or persist documents. Pair it with your own authorized editor or archive workflow to act on a stable selected ID.
