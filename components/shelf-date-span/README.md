# Shelf Date Span

Filter a local set of dated archive records with an inclusive date window. The archive ruler and date fields edit a draft; the component shows its matching documents before the host receives a committed window.

## Contents

- [Try the shelf calendar](#try-the-shelf-calendar)
- [Provide dated records](#provide-dated-records)
- [Brush, type, apply, and reset](#brush-type-apply-and-reset)
- [Understand civil dates](#understand-civil-dates)
- [Read the applied filter](#read-the-applied-filter)
- [Styling and boundaries](#styling-and-boundaries)

## Try the shelf calendar

Open the [Shelf Date Span demo](https://brajesh31-dev.github.io/indexwell-ui/components/shelf-date-span/demo.html). Six dated records run from 3 February to 21 April 2026. The inclusive window from 14 February to 17 March shows **Press docket**, **Route map**, and **Margin proofs**, including both endpoints. Apply commits that range. Reset restores all six records.

## Provide dated records

[Download the standalone module](https://brajesh31-dev.github.io/indexwell-ui/components/shelf-date-span/index.js) and serve it beside the host page. Assign at most 64 small metadata records with stable IDs and civil dates. No URLs, file bodies, or timestamps are required.

```html
<iw-shelf-date-span id="archive-window"></iw-shelf-date-span>
<script type="module">
  import './shelf-date-span.js';

  const windowPicker = document.querySelector('#archive-window');
  windowPicker.records = [
    { id: 'proof', title: 'Press docket', date: '2026-02-14' },
    { id: 'map', title: 'Route map', date: '2026-03-02' },
  ];
  windowPicker.addEventListener('shelfdatespanchange', ({ detail }) => {
    showApprovedRecordWindow(detail.range, detail.results);
  });
</script>
```

## Brush, type, apply, and reset

| Intent | Input |
| --- | --- |
| Preview a span | Drag horizontally on the ruler or type into the native **Start date** and **End date** fields. The resulting list and count update without changing the applied range. |
| Select only one day | Tap the ruler position, or set both dates to that same day. |
| Refine with keys | Focus the ruler and use Left/Right to move the draft end by one civil day; Shift + arrow moves the start. Home restores the full archive as a draft. Native date fields remain sufficient on their own. |
| Cancel a brush | Escape or pointer cancellation restores the exact draft that preceded the captured gesture. Vertical touch scrolling does not change it. |
| Commit or reset | Activate **Apply date span** or **Reset date span**. The latter restores the data set's earliest-to-latest span. |

The ruler covers the data set's bounds; the native date fields can also specify an empty-but-valid result outside those bounds. An incomplete or reversed draft is identified explicitly, with Apply unavailable. The reduced-motion setting removes the brief visual acknowledgment on apply while preserving the live count and status.

## Understand civil dates

Dates are strict Gregorian strings in `YYYY-MM-DD` form, from year 0001 through 9999. Leap years follow the Gregorian century rule. Record dates and range endpoints are compared inclusively without local-time conversion, time-of-day cutoffs, or timezone shifts. The brush maps integer civil days on a ruler. Exported pure `civilDateToDay` and `civilDayToDate` use signed whole days relative to 1970-01-01; invalid values return `null` and an empty string, respectively.

Each ID and title is required. The component ignores duplicate IDs and invalid dates; results preserve the supplied record order. Assigning a new record set resets the window to its full default span. An empty data set has empty endpoints and results.

## Read the applied filter

Read `range` for the committed endpoints, `draftRange` for proposed endpoints, and `value` for a fresh `{records, range, results}` snapshot. A valid programmatic `range` assignment sets both draft and applied endpoints without a user event.

When Apply or Reset changes the committed range, the composed, bubbling `shelfdatespanchange` event contains a frozen snapshot plus `action` and `source`. Moving a brush, typing dates, discarding an uncommitted draft, or confirming an unchanged span does not emit a new committed event. Treat the returned IDs as view metadata rather than an authorization to retrieve documents.

## Styling and boundaries

The `controls`, `ruler`, and `preview` parts adapt to your page. Start with the `--span-paper`, `--span-board`, and `--span-blue` tokens and preserve focus, preview, and applied status. The component filters the host's small array only. It never opens, queries, or uploads archive files and does not interpret a date as a timestamp.
