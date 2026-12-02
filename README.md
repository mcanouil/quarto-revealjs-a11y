# Reveal.js A11y

A Quarto extension that makes Reveal.js presentations usable: a skip link, real focus indicators, font size and spacing controls, a transcript, a pointer indicator, and screen reader announcements, all reachable from a settings menu and the keyboard.

## Installation

```bash
quarto add mcanouil/quarto-revealjs-a11y@0.3.3
```

This will install the extension under the `_extensions` subdirectory.

If you're using version control, you will want to check in this directory.

## Switching the plugin off

The plugin is on for each deck that lists it.
To leave one deck as Quarto makes it, set `enabled: false`:

```yaml
revealjs-a11y:
  enabled: false
```

## Documentation

The full documentation lives at <https://m.canouil.dev/quarto-revealjs-a11y/>: every option and its default, the keyboard shortcuts, what persists between visits, the print behaviour, and a deck with every control enabled so you can try them.

[`example.qmd`](example.qmd) is a short, standalone starting point you can copy.

## Licence

[MIT](https://github.com/mcanouil/quarto-revealjs-a11y?tab=MIT-1-ov-file#readme).
