# Integrate Indexwell into an archive

Start with the decision a visitor needs to make, not the animation. Folder Index Rail helps someone inspect a known group. Shelf Date Span lets them narrow a compact collection to an interval. Archive Selection Basket collects a shortlist. Edition Proof answers a different question: what changed between two editions? Use the smallest control that solves that task.

## Contents

- [Install one control](#install-one-control)
- [Connect date filtering to a shortlist](#connect-date-filtering-to-a-shortlist)
- [Compare the right fields](#compare-the-right-fields)
- [Keep event boundaries honest](#keep-event-boundaries-honest)
- [Check the integration before shipping](#check-the-integration-before-shipping)

## Install one control

The root package is a private development workspace. Use a component's version-pinned command listed in the [gallery](https://brajesh31-dev.github.io/indexwell-ui/) or install the corresponding [checksummed archive](RELEASE.md). You can also serve its standalone JavaScript with no package manager. Don't combine the module download and package import on the same page: choose one deliverable and import it once.

For scoped GitHub Packages, point that single scope at GitHub. Leave your normal registry in place for other dependencies:

```ini
@brajesh31-dev:registry=https://npm.pkg.github.com
```

Never paste a registry token into browser markup or a public project. For local starter use, follow [TEMPLATE.md](../TEMPLATE.md).

## Connect date filtering to a shortlist

[Try the composed example](../examples/compose/index.html) to see the actual interaction with two controls. A host can wire two controls together without either importing the other. The example uses two original records and direct browser modules. Serve the modules and HTML together, then enter a date span and apply it. The basket receives only the resulting records.

```html
<iw-shelf-date-span></iw-shelf-date-span>
<iw-archive-selection-basket capacity="2"></iw-archive-selection-basket>

<script type="module">
  import "./shelf-date-span.js";
  import "./archive-selection-basket.js";

  const dates = document.querySelector("iw-shelf-date-span");
  const basket = document.querySelector("iw-archive-selection-basket");
  const visibleToThisUser = [
    { id: "index", title: "Workshop index", date: "2026-03-02" },
    { id: "proof", title: "Edition proof", date: "2026-03-17" },
  ];

  dates.records = visibleToThisUser;
  basket.records = dates.value.results;
  dates.addEventListener("shelfdatespanchange", ({ detail }) => {
    basket.records = detail.results;
  });

  basket.addEventListener("archiveselectionhandoff", ({ detail }) => {
    // Ask your host to present a review screen. This event does not export files.
    const shortlist = detail.selectedIds;
    console.info(shortlist.length + " records ready for review");
  });
</script>
```

This wiring scopes the basket to the current date result. If someone checks an item, then applies a filter that removes it from the available records, the basket cannot retain an ID that no longer exists in its input. Decide whether that behavior is right for your app. For a cross-filter shortlist, maintain selection in the host and give the basket a stable permitted pool rather than replacing its source on every applied filter.

Set civil dates in the archive's intended calendar before passing records to the control. A date like `2026-03-02` is not a UTC timestamp. Keep server-side filtering and access checks for large or permissioned datasets.

## Compare the right fields

Set `beforeFields` and `afterFields` on [Edition Proof](../components/edition-proof/README.md). Use IDs such as `call-number` or `rights-note`, not visible labels as keys. Omit a field only when it was genuinely absent. If the field existed with a deliberately empty value, put the same ID in the edition with `value: ""`. Do not use this component to parse binary files or claim a word-level diff.

## Keep event boundaries honest

| Visitor action | Host response |
| --- | --- |
| Preview a date window or relation | Keep network and storage unchanged. Show what would happen first. |
| Apply a date filter or link | Use the documented committed snapshot. Validate it again before a real save. |
| Reveal or filter comparison rows | Treat it as presentation state; leave both source editions intact. |
| Copy a citation | Only mark copy successful on the documented clipboard success event. Leave manual copy as a separate path. |
| Hand off a shortlist | Resolve IDs against current permissions before downloading, sharing, or saving a record list. |

Read [Privacy and data handling](PRIVACY.md) before wiring events to analytics or logs.

## Check the integration before shipping

- Start with fictional records, including an empty title, an intentionally blank comparison field, and an unavailable ID. Verify the host handles each state without allowing unlisted records.
- Use Tab, Space and Enter through the workflow before testing a pointer gesture. Add a 390 CSS px run, increased text size and reduced motion.
- Run from a clean archive or fresh dependency install, not a checkout that already registers the components.
- Confirm the real production site serves the pinned module and that no preview or selection alone triggers an external write.

The repository's [testing guide](TESTING.md) lists local checks and their limitations. Your application remains responsible for its own network, assistive-technology, and permission tests.
