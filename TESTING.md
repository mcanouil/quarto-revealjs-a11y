# Testing accessibility

This extension builds custom ARIA semantics, keyboard handling, and screen-reader announcements.
Automated tooling catches structural regressions, but screen-reader behaviour must be verified by hand.
Run both before a release.

## Automated checks

The `Test` GitHub Actions workflow runs the extension test framework on the decks in `tests/`.
Each deck sets the options that it needs, and its front matter names the scripts of `tests/_checks/` that open the rendered deck in a headless browser.
The scripts serve the deck over HTTP, because axe-core is an ES module that the browser refuses to load from `file://`.

Run the tests from the root of the repository:

```bash
npm ci --prefix tests
npx --prefix tests playwright install --with-deps chromium
quarto pandoc lua tests/_extensions/mcanouil/extension-test/run.lua
```

To run one deck, add `--filter` and its name, such as `--filter options`.

| Deck | What it checks |
| --- | --- |
| `defaults.qmd` | A deck that sets no option: each feature that is on, axe-core, the keyboard order, the settings panel, the skip link, and the transcript. |
| `switched-off.qmd` | The same features, with each option off. |
| `options.qmd` | The values that a deck can set, the print view, and the choices that the plugin stores for the reader. |
| `features-off.qmd` | The objects that turn a feature off, and a transcript written by hand. |
| `invalid-values.qmd` | The limits and the fallback values. |
| `unquoted-values.qmd` | A digit as a shortcut, and a list of fonts that is not a list. |
| `enabled-off/deck.qmd` | A deck that turns the plugin off against `_metadata.yml`. |
| `high-contrast.qmd` | The colours of the panel, the transcript, and the pointer in high contrast. |
| `fragments-separate.qmd`, `fragments-together.qmd` | The pages of a printed deck with fragments. |

`defaults.qmd` turns on the axe-core check of Quarto (`axe: {output: json}`), which scans every slide and logs the result as JSON.
The test fails on a serious or critical violation.
`example.qmd` is not used for this, because it ships an image without alternative text to show `alt-text-warnings`.

## Skip link width check

`tests/_checks/skip-link-check.mjs` opens the deck at 320 px, the width of WCAG 1.4.10, and moves the focus to the skip link with Tab.
The focused link must keep its absolute position and sit inside the window.
The `.reveal a { position: relative }` rule of reveal.js (`reveal.css`) must not undo the centring of the link.
Under reduced motion, the link must have no transition, so the rules that scope the link must also reach the reduced motion rule.

## Transcript focus check

`tests/_checks/transcript-focus-check.mjs` opens the transcript of the deck and walks the dialog with Tab and Shift+Tab.
Each visible link must be a stop, in both directions, and the focus must stay in the dialog.
The check adds links to the last slide, so a link is the last element of the dialog, where the focus wraps.
A link that is not displayed, is invisible, or has `tabindex="-1"` must not be a stop.

## Slide landmark keyboard check

`tests/_checks/landmarks-check.mjs` walks the tab order of the same deck in a headless browser, because axe-core cannot see which slide an element belongs to.
It checks that the current slide reaches its own `iframe` and its own `tabindex`-focusable widget, that no other slide is reachable, and that a slide is still reachable after the reader leaves it and comes back.
A slide inside a vertical stack is checked as well, because the stack that holds it must stay live.
The stack itself is not a region, and no two slide regions share a name, so axe-core has no `landmark-unique` finding to report.
It also checks the views where every slide is legitimately on screen: a slide stays clickable in the overview, and no slide is made `inert` in the print view or the scroll view.
A change of view while the deck is open is checked too, because reveal.js rebuilds the slides from a copy of their markup taken when the scroll view started.
The focus is checked as well: it moves to the new slide when the reader leaves a slide with the focus inside it, and it stays where it is when a dialog outside the deck holds it.

The accessibility settings panel shares the tab order with the slides, so the same walk checks it.
No control inside the closed panel is reachable, in every view.
The panel gives the focus back to the control it was opened from, and takes the current slide when that control is gone or sits on a slide the deck has left.
Each route that closes the panel is checked: `Escape`, the close button, and the backdrop.

To inspect any deck interactively, add `axe: {output: document}` under the `revealjs` format and open it with `quarto preview`; axe-core violations are reported on the page itself.
Use the manual checklist below for behaviour axe-core cannot see.

## Manual checklist

### Keyboard only (no mouse)

- `Tab` from page load reveals the skip link; activating it moves focus to the slide content.
- `+`, `-`, and `0` change and reset the font size, and each change is announced.
- `T` opens and closes the transcript; focus is trapped inside it and `Escape` closes it.
- `P` toggles the pointer indicator and it follows keyboard focus.
- `A` opens the settings menu; focus is trapped, every control is reachable, and `Escape` closes it.
- Arrow keys still navigate slides when no overlay is open.

### Screen reader

Test with VoiceOver (macOS, Safari) and NVDA (Windows, Firefox).

- Navigating slides announces the slide number, total, and title.
- Showing and hiding fragments announces their content.
- Navigating to a slide with a different `lang` (the French slides in `example.qmd`) announces the language change, and navigating back announces the change back. No announcement fires on first load or when the language is unchanged.
- Each slide is reachable as a labelled region.
- The transcript reads as a linear document with no duplicated headings.
- Every settings-menu control has a meaningful label and reports its state.

### Operating-system preferences

- With `prefers-reduced-motion` enabled, slide transitions and animations are disabled.
- With high-contrast mode on, text, links, code, tables, and the pointer remain legible.

### Print to PDF

- Export with `?print-pdf`: the menu, pointer, skip link, and status region are hidden, and user-preference overrides are reset.
- With `transcript: {print: true}`, the transcript appears below each slide.
- With `pdf-separate-fragments: true` on the format, each fragment state is its own page, preceded by the slide before anything is revealed.
