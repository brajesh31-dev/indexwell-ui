# Revision Spine

Read a document’s chronological changes without replacing or opening the source file. The copper marker moves along a physical-looking register. A scrub previews a revision and commits the selection only on release.

## Contents

- [Try the bound register](#try-the-bound-register)
- [Add a revision spine](#add-a-revision-spine)
- [Read a lineage with keyboard, touch, or mouse](#read-a-lineage-with-keyboard-touch-or-mouse)
- [Own the revision state](#own-the-revision-state)
- [Styling and boundaries](#styling-and-boundaries)

## Try the bound register

Open the [Revision Spine demo](https://brajesh31-dev.github.io/indexwell-ui/components/revision-spine/demo.html). The field guide starts at editor sign-off. Pull the copper marker back to **Registration pass** to read the earlier mechanical corrections. Press Escape before release to keep your original place.

## Add a revision spine

[Download the standalone module](https://brajesh31-dev.github.io/indexwell-ui/components/revision-spine/index.js), serve it yourself, and assign the history from oldest to newest. The component does not reorder locale-specific date strings or fetch history.

```html
<iw-revision-spine id="revision-register"></iw-revision-spine>
<script type="module">
  import './revision-spine.js';

  const spine = document.querySelector('#revision-register');
  spine.revisions = [
    { id: 'first', label: 'First proof', date: '14 Feb 2026',
      summary: 'Established the margin grid.', changes: ['Set the caption measure.'] },
    { id: 'aligned', label: 'Registration pass', date: '19 Feb 2026',
      changes: ['Aligned the copper and indigo marks.'] },
  ];

  spine.addEventListener('revisionspinechange', event => {
    console.log(event.detail.selectedId);
  });
</script>
```

## Read a lineage with keyboard, touch, or mouse

| Intent | Input |
| --- | --- |
| Inspect a tentative revision | Pull the rail with a mouse or horizontal touch gesture. The panel is marked **Preview** and state stays unchanged. |
| Commit the current preview | Release the rail. Tapping a rail position also selects it. |
| Keep the previously selected revision | Press Escape or cancel the captured pointer. Vertical touch scrolling does not select a revision. |
| Step deliberately | Use **Previous revision**, **Next revision**, the native **Revision position** range, or arrow keys on the rail. |
| Jump to either end | Press Home or End on the rail or native range. |

The polite announcement changes only when selection commits. Reduced motion removes the brief panel-settle animation; the marker, preview, and controls remain available.

## Own the revision state

Provide up to 24 records with nonempty, unique `id` and `label` strings. Date and summary are optional; a change list contains up to eight nonempty plain-text entries. The supplied order is preserved. The last valid record is selected when a previous selection cannot be preserved across a history replacement.

The fresh `value` snapshot includes `revisions`, `selectedId`, and a zero-based `index` (or `-1` with no records). A valid ID assigned to `selectedId` selects that entry without an event. When the user commits a different revision, the bubbling/composed `revisionspinechange` event includes the snapshot plus input `source`. A repeated selection or discarded preview does not emit an event.

## Styling and boundaries

Use the `register`, `track`, and `detail` parts for integration. Ink and papers can be tinted with `--spine-ink`, `--spine-paper`, `--spine-blue`, and `--spine-rust`; preserve readable contrast for the labels and preview outline.

This is a read-only history viewer. The consumer owns timestamps, sorting, history retention, and access permissions. Dates and change entries are rendered as text, not interpreted as HTML. The component does not open, upload, restore, or mutate files.
