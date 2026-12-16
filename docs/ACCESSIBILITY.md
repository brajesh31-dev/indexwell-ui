# Accessibility

Indexwell should be usable when the folder effect is shortened, when pointer input is unavailable, and when someone needs more time to read the selected content. Treat motion as an explanation of state, not as the only way to find or operate it.

## Contents

- [Folder Index Rail review](#folder-index-rail-review)
- [Readout and announcements](#readout-and-announcements)
- [Reduced motion and visual clarity](#reduced-motion-and-visual-clarity)
- [Review procedure](#review-procedure)
- [Limits of current evidence](#limits-of-current-evidence)
- [Route a record without dragging](#route-a-record-without-dragging)
- [Browse revisions without scrubbing](#browse-revisions-without-scrubbing)
- [Read and edit record labels](#read-and-edit-record-labels)
- [Link records without drawing](#link-records-without-drawing)
- [Build and hand off a shortlist](#build-and-hand-off-a-shortlist)
- [Copy a citation without a clipboard permission](#copy-a-citation-without-a-clipboard-permission)
- [Change a date window without brushing](#change-a-date-window-without-brushing)
- [Review edition differences by keyboard](#review-edition-differences-by-keyboard)
- [Search without unexpectedly opening a result](#search-without-unexpectedly-opening-a-result)

## Folder Index Rail review

Folder Index Rail uses a native disclosure button, a group of file buttons, and a separate labeled document-detail section. These are the expected paths to verify with the actual component.

| User task | What must be observable |
| --- | --- |
| Reach and leave the rail | Focus **Open folder** and press Enter or Space. Opening with the keyboard moves focus to the active file if any are present. The closed group is inert; Tab and Shift+Tab can leave the control. |
| Identify and explore files | Titles name the native file buttons. Arrow keys move through the group, and Home/End reach its first and last positions. These movements change focus, not the selected file. |
| Inspect a file or dismiss the tray | Activate a focused file with Enter or Space, or click/tap it. Escape closes the tray and restores focus to the disclosure button. |
| Move past the rail on a phone | Scroll the page without selecting a file; a longer file set can scroll within the rail. With more than three files, **Jump to file** provides a native select alternative. |
| Find the selected content | Pressed state and the document-detail heading refer to the same file; the committed change is announced without moving focus to the heading. |
| Use an alternate presentation | Reduced motion removes the pocket and card transitions; the labels, keyboard controls, focus, and document details remain available. |

Do not add an ARIA tab role simply because the design looks like filing tabs. Navigation to pages and switching local content have different semantics. Use native elements first, and if a composite pattern is chosen, document its exact key and focus behavior. Preserve the ability to follow valid destinations if they are ordinary links.

## Readout and announcements

A visible label should identify the accepted folder, including after a rapid sequence of inputs. A polite status message can be useful when a same-page selection changes content without moving focus. Do not simultaneously move focus and send repetitive announcements for the same routine action. Avoid a live region for temporary pointer emphasis, animation progress, or repeated selection of the same folder.

If revealing content moves focus, place it at a meaningful target and keep reverse navigation predictable. Never remove a focused element from the DOM without an intentional replacement focus target. Keep inactive content from intercepting focus when the implementation makes it unavailable.

## Reduced motion and visual clarity

Honor the system's reduced-motion preference. Check that a shorter transition or immediate state change does not skip a focus update or suppress the result. Make sure focus and selection continue to stand out in forced colors and at increased zoom. Test the actual paper, text, accents, and illustrations; a color name or pale background does not establish contrast.

Keep artwork descriptive where it provides information and decorative where the nearby text is complete. Button names should identify the action and target without requiring the user to interpret the artwork. At narrow widths and enlarged text sizes, keep labels readable and avoid horizontal overflow on the page.

## Review procedure

1. Open the standalone demo. Use only the keyboard to enter, select at least two distinct folders, revisit the first, and leave the control. Confirm that focus, accepted selection, and visible content agree.
2. On a touch device or a clearly labeled emulation, scroll around the component. Perform the accepted interaction and interrupt another one. Compare the states and resulting signals.
3. Repeat with reduced motion. Change the preference while the page is open if the control observes it; verify that subsequent actions still work.
4. Zoom and enlarge text, then inspect contrast and focus indicators over all actual art. In forced colors, check that selected and focused items are distinguishable.
5. In a named screen reader and browser combination, verify accessible names, reading order, and whether the result is announced once. Record the exact versions and findings.

## Limits of current evidence

This guide is a review plan, not an accessibility certification or a hardware support promise. Automated role, focus, and event checks complement—not replace—manual review with assistive technology. Record which combinations were actually exercised and distinguish emulated touch from device testing. See [Testing](TESTING.md) for evidence requirements.


## Route a record without dragging

In Review Triage Tray, every record has a labeled move control in addition to its drag handle. Open that control, choose the destination, and confirm it using the native platform behavior. The same committed state is used for gesture-based and native moves. Undo is a separate button and does not require reconstructing the drag. Keep accessible names unique in real data: two identical titles may need a useful context label, such as a revision or project identifier.


## Browse revisions without scrubbing

Revision Spine provides labeled Previous and Next buttons and a native revision slider as alternatives to direct scrubbing. The rail supports arrows and Home/End. Scrubbing previews a possible revision; Escape cancels without an announcement of a changed selection. Keep revision labels distinct and readable, and include the date and change summary in text. Reduced motion changes the transition, not which revision is selected.


## Read and edit record labels

Label Press uses named native toggles with pressed state, a separate current-label list, and an Undo button. Focus stays on the activated label; the committed result is announced separately. The stamp effect should never be the only sign that a label is applied. Use concise labels that remain distinguishable with the record hidden, and check that keyboard and touch users can undo the same last action.


## Link records without drawing

Reference Ledger uses two labeled native selects and explicit buttons to Link, Unlink, and Undo. A line in the gutter hints at the current or proposed relation; it is not the only description. Verify the readable Current links region and announcement after commit. Previewing the two selected items must not change that list or imply that a link is saved. Keyboard and touch users can complete the task without tracing a wire or dragging a card.


## Build and hand off a shortlist

An available record is a native checkbox named by its title. The basket shows the accepted selection in insertion order; its remove buttons name the one record they affect. Space on a record and Enter on an action must be enough to add, remove, clear, undo, and hand off without a drag gesture.

When the basket is full, keep selected records removable and explain why more cannot be added. Do not use a transient toast as the only explanation; the count and capacity reason should remain legible after animation settles. A handoff is a separate action from editing a shortlist. Keep it unavailable when there is nothing to hand off.

At a narrow viewport, verify both the record list and the basket remain readable without horizontal scrolling. With reduced motion, the same checked state, count, selected order, and handoff remain available without movement. When extending the artwork, preserve checkbox labels and focus outlines rather than making the illustrated slips the only interactive surface.


## Copy a citation without a clipboard permission

Citation Slip names the format selector and the readonly citation field separately. Choose a format using the native selector, then read or select the result. The choices should change only the text. Avoid moving focus, claiming success, or writing to the clipboard during format selection.

Use **Copy citation** for an intentional clipboard write. If the browser refuses it, keep the text visible and provide **Select citation** plus a plain-language instruction to use the system Copy command. A manual selection is not a verified clipboard write. Do not notify surrounding UI that a copy succeeded in that state.

Read the result at narrow widths with long titles and when optional metadata is absent. With reduced motion enabled, the citation and status should settle immediately without changing any text or keyboard action. Require a keyboard path through both the successful-copy and manual-selection cases.


## Change a date window without brushing

Shelf Date Span provides native fields for the starting and ending dates. Their display can follow the browser's locale even though the programmatic values remain `YYYY-MM-DD`. Users must be able to narrow, apply, and reset a window with those fields and named buttons. The pointer brush is an additional action, not a requirement for reaching a particular date.

Show the draft and applied window distinctly. A preview count should not appear to confirm a filter before **Apply date span** is activated. When the start falls after the end, describe the problem in text and retain the previously applied results. Do not rearrange dates silently to make them valid. Test cancellation and repeated input without relying on color or motion to distinguish the committed state.


## Review edition differences by keyboard

Edition Proof keeps the field name associated with both comparison columns. “Before” and “After” must remain understandable at narrow widths. Meaningful labels such as “Not present” and “Empty value” should accompany the visual states; red or pale ink alone cannot communicate whether a field was removed or was deliberately left blank.

The native **Show changes only** checkbox hides unchanged entries while leaving the editions untouched. **Next difference** moves focus to a meaningful field label, announces where it went, and works without a pointer. A filtered or empty comparison still needs a clear status and a path back to the unfiltered view.


## Search without unexpectedly opening a result

Finding Aid Search uses a native search field, an archive-type selector, a named results region, and individual result buttons. Typing, submitting a query, or changing type must not open a document. Tab to a named result and activate it with the keyboard, or tap it directly. Do not rely on a hover animation to make the current action discoverable.

Keep a readable count and a recovery message for zero results. Resetting or widening the query should not require a pointer. Avoid moving focus away from the search field during result updates. When verifying assistive-technology behavior, listen for count updates and check that selecting a result does not produce a duplicate host announcement for the same action.
