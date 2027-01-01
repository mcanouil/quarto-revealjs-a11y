# Changelog

## Unreleased

- fix: Start the deck when a `shortcut` is an unquoted digit, such as `shortcut: 5`, or when `font-families` is not a list. The plugin stopped with an error, and the slides never appeared. (#66)
- fix: Announce every fragment that one step shows or hides, when several share a `fragment-index`. Only the first one was announced. (#67)
- fix: Count the vertical slides in the slide announcement. The last slide of a deck with a vertical stack was announced with a number below the total. (#67)
- fix: Ignore a stored local font when `font-selection` is `false`. A font picked on another deck of the same site still applied. (#68)
- fix: Keep a stored font size between `font-size-min` and `font-size-max`. A size chosen on another deck of the same site applied as it was. (#68)
- fix: Raise `font-size-step: 0` to 1, as for every other value below 1. It gave the default step of 10. (#68)
- fix: Announce every fragment that one step shows or hides, when several share a `fragment-index`. Only the first one was announced.
- fix: Count the vertical slides in the slide announcement. The last slide of a deck with a vertical stack was announced with a number below the total.
- fix: Ignore a stored local font when `font-selection` is `false`. A font picked on another deck of the same site still applied.
- fix: Keep a stored font size between `font-size-min` and `font-size-max`. A size chosen on another deck of the same site applied as it was.
- fix: Raise `font-size-step: 0` to 1, as for every other value below 1. It gave the default step of 10.
- fix: Let the **Print transcript** switch turn off the transcript of a deck that sets `transcript.print: true`. The switch said that the transcript was excluded, and it was still printed.

## 0.4.4 (2026-12-30)

- fix: Reach the links of the transcript with Tab and Shift+Tab. The focus trap of the dialog ignored them. (#62)

## 0.4.3 (2026-12-23)

- fix: Let Quarto 2 load an extension that embeds this plugin. Quarto 2 still renders the slides without the plugin, and warns about it.

## 0.4.2 (2026-12-14)

- fix: Keep the focused skip link inside a narrow window. A Reveal.js rule on every deck link moved it, so at 320 px it ran past the right edge.

## 0.4.1 (2026-12-09)

- fix: Give each slide region its own name. A stack of vertical slides is no longer a region, because it took the name of its first slide and axe reported `landmark-unique`.

## 0.4.0 (2026-12-02)

- feat!: Add the `enabled` option, and read every option from an object. Set `revealjs-a11y: { enabled: false }` to leave a deck as Quarto makes it. The old form `revealjs-a11y: true` is no longer read, so write `revealjs-a11y: {}` or leave the key out.

## 0.3.3 (2026-12-01)

- fix: Show local font names that contain a backslash correctly in the font picker. The backslash was not escaped, so the name broke the preview style of its list item.

## 0.3.2 (2026-12-01)

- fix: Move the focus to the new slide again with Quarto 1.11.7 and later. Quarto now focuses the deck before it hides the slide you leave, and the focus stayed there. (#43)
- build: Require Quarto 1.11.9 or later, the release the plugin is now tested against. (#43)

## 0.3.1 (2026-11-27)

- fix: Hide the shadow of the settings panel while the panel is closed. The closed panel sits off-screen, and its shadow showed as a dark strip at the edge of every slide.

## 0.3.0 (2026-09-23)

### Bug Fixes

- fix: Apply high contrast to the plugin's own chrome. The settings panel, the transcript overlay, the pointer and the page background around the slides kept their usual colours, because the class went on the deck and all four sit outside it.
- fix: Print the fragment build-up again. RevealJS separates fragments itself, and the plugin both did that work a second time and forced every fragment visible, so each page carried the whole slide.

### Removals

- feat: Remove the `data-pdf-separate` and `data-pdf-no-separate` slide attributes. They belonged to the duplicate separation, and RevealJS has no per-slide equivalent, so `pdf-separate-fragments` now decides for the whole deck.

### Documentation

- docs: Serve the extension's social card as the Open Graph image, so a shared link shows the card rather than the first image on the page. (#31)
- docs: Split the examples into one page per topic, so every option has a worked configuration and a description of what it does.

## 0.2.3 (2026-08-24)

- fix: `slide-landmarks` uses `inert` to take slides other than the current one out of the tab order. Content that is focusable only through `tabindex` returns to the tab order on its own slide, and content that is tabbable without a `tabindex`, such as an `iframe`, no longer stays in it. (#25)
- fix: `slide-landmarks` keeps every slide available to assistive technology in the print view and the scroll view, and keeps every slide clickable in the overview. This holds when the reader changes view while the deck is open. (#25)
- fix: `slide-landmarks` moves the focus to the new slide when the reader leaves a slide with the focus inside it. The next `Tab` continues from the slide, not from the top of the document. (#25)
- fix: The accessibility settings panel uses `inert` while it is closed. `Tab` goes to the content of the slide, not through the controls of the panel. (#27)
- fix: The accessibility settings panel gives the focus to the current slide when it closes and the control that held the focus is gone, or sits on a slide the deck has left. (#27)

## 0.2.2 (2026-08-01)

### Documentation

- docs: Add a documentation website under `docs/`, built on the `atelier` project type and published to <https://m.canouil.dev/quarto-revealjs-a11y/>, including a deck with every control enabled.
- docs: Trim `README.md` to a landing page pointing at the website.
- docs: Add the Pages workflow, which renders `docs/` on pull requests and deploys it from the release tag.
- docs: Add the Quarto Extensions Updates workflow, scanning `docs` for the website's own dependencies.

## 0.2.1 (2026-06-18)

- fix: increase `letter-spacing`, `word-spacing`, and `line-height` selectable maximum values.

## 0.2.0 (2026-06-17)

### New Features

- feat: announce language changes to screen readers when navigating between slides with different `lang` attributes (`announce-language-changes` option, enabled by default).
- feat: allow zooming by overriding the Reveal.js viewport meta that set `user-scalable=no` (`viewport-zoom` option, enabled by default; WCAG 1.4.4).
- feat: add transcript view that linearises slide content into a screen-reader-friendly document (`transcript` option). Authors can provide custom transcript text via `::: {.transcript}` blocks; otherwise the slide's visible content is used. Optionally show transcript below each slide in print-pdf mode with `transcript: {print: true}`.
- feat: add pointer/focus indicator for low-vision users (`pointer-indicator` option). A configurable spotlight follows the cursor or keyboard focus, with size and colour adjustable from the accessibility menu.
- feat: improve print-pdf output by resetting user preferences, hiding interactive UI, preserving backgrounds, and supporting per-slide fragment separation via `{data-pdf-separate="true"}` and `{data-pdf-no-separate="true"}` attributes.

### Fixes

- fix: label the bundled reveal.js-menu toggle button so screen readers announce it (`slide-menu-a11y`).
- fix: queue and coalesce status announcements so rapid slide or fragment changes are no longer lost to the `requestAnimationFrame` race; consecutive duplicates are dropped and queued messages are flushed at a polite cadence.
- fix: validate `pointer-indicator.size` (numeric, clamped to `[16, 800]` px) and `pointer-indicator.colour` (parsed as a CSS colour) at configuration time; invalid values fall back to defaults and are reported via `console.warn`.
- fix: render the local font picker in chunks via `requestAnimationFrame` so very large font collections no longer block the main thread; search input is debounced.
- fix: replace the generic "Could not access local fonts" message with permission-aware help text covering denial, insecure contexts, and unsupported browsers.
- fix: cancel the in-flight announcement timer and clear the queue on plugin teardown.
- fix: treat `alt=""` as a valid decorative-image declaration; the "missing alt text" warning is now only shown when the `alt` attribute is absent entirely.

## 0.1.1 (2026-04-01)

### Fixes

- fix: remove version-specific reference (added from CI/CD) from the GitHub repository link to ensure it always points to the latest version.

## 0.1.0 (2026-03-30)

### New Features

- feat: Initial release with skip navigation, focus indicators, reduced motion, high contrast mode, font size controls, font selection, slide landmarks, alt text warnings, and screen reader announcements.
