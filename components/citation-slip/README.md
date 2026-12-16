# Citation Slip

Format an archival source, inspect the resulting text, then deliberately copy it. The slip offers three project conventions rather than claiming compliance with formal citation styles.

## Contents

- [Try the bibliographic desk](#try-the-bibliographic-desk)
- [Prepare a record](#prepare-a-record)
- [Punctuation and escaping](#punctuation-and-escaping)
- [Copy and manual fallback](#copy-and-manual-fallback)
- [Listen for deliberate actions](#listen-for-deliberate-actions)
- [Styling and boundaries](#styling-and-boundaries)

## Try the bibliographic desk

Open the [Citation Slip demo](https://brajesh31-dev.github.io/indexwell-ui/components/citation-slip/demo.html). Its sample field-guide record has all optional metadata. Switch formats and verify that nothing was copied, then request a copy. If clipboard access is unavailable, the text is selected for your device's Copy command, and no successful-copy event fires.

## Prepare a record

[Download the standalone module](https://brajesh31-dev.github.io/indexwell-ui/components/citation-slip/index.js). The custom element needs one stable record ID and a nonempty title. Add author, four-digit year, collection, reference code, and absolute URL as available. A blank or unusable field is omitted.

```html
<iw-citation-slip id="slip"></iw-citation-slip>
<script type="module">
  import './citation-slip.js';

  const slip = document.querySelector('#slip');
  slip.record = {
    id: 'field-guide',
    title: 'Coastal field guide',
    author: 'Mira Shah',
    year: 2024,
    collection: 'North Ridge Archive',
    referenceCode: 'A–17',
    url: 'https://example.org/archive/coastal-guide',
  };
</script>
```

## Punctuation and escaping

| Format | Exact structure |
| --- | --- |
| Research note | Start with author and optional parenthesized year, then the title, then collection and code joined by a comma, then the URL. Present text groups end with a period unless they already end in period, exclamation mark, or question mark; the URL has no added punctuation. Without an author, a supplied year follows the title in parentheses. |
| Catalog label | Join the title, author, year, collection, and reference code with a middle dot and spaces. A compact label never includes a URL. |
| Markdown link | Put the escaped title in a Markdown link with an angle-delimited destination when a valid URL exists; otherwise keep the escaped title alone. Append the available author, year, collection, and code after a spaced em dash, separated by commas. |

Every format omits absent fields and associated punctuation. Text is normalized to a single line. Markdown escapes backslashes, backticks, asterisks, underscores, square and curly brackets, hash, tilde, vertical bar, and angle brackets. It also escapes leading list markers where applicable. The Markdown destination uses the normalized URL in angle delimiters, escaping literal angle brackets in the URL as percent codes. This makes parentheses in an otherwise valid URL part of the destination rather than Markdown syntax.

A URL is accepted only if it explicitly starts with HTTP(S), parses as an absolute URL, contains no control characters or embedded credentials, and falls within the length limit. Relative, file, data, and JavaScript URLs are discarded. The component does not open, fetch, or render user URLs as active links.

## Copy and manual fallback

Choose **Copy citation** to request the browser clipboard. Use a secure context where the host allows clipboard writes. If permission is denied or the Clipboard API is unavailable, the component displays a fallback notice and selects the current read-only text for a manual Copy command. **Select citation** is always available for a nonempty slip, including while a clipboard request is pending. It selects text but never copies.

The selected format can be changed with the keyboard or native touch select. The same information is present with reduced motion; only the brief reveal settle is removed.

## Listen for deliberate actions

Read `value` for a defensive `{record, format, text}` snapshot. Set `record` and `format` programmatically without events. `citationslipformatchange` bubbles and composes only after a new format is selected from the native control, with the frozen snapshot and `source: 'form'`.

`citationslipcopy` bubbles and composes only after the browser confirms a write. It carries the exact frozen snapshot passed to the clipboard when the action began, a `source` (button, keyboard, or touch), and `method: 'clipboard'`. A pending copy can finish after a new format or record has been chosen; it continues to describe the original bytes. The component cannot tell whether a later manual Copy command succeeded and does not claim it did.

## Styling and boundaries

Use `record` and `slip` parts and the `--citation-lilac`, `--citation-paper`, and `--citation-blue` design tokens to integrate the controls. The output remains plain text; it does not render Markdown, contact web services, or scrape citation metadata. Verify records and any formal publication requirements independently.
