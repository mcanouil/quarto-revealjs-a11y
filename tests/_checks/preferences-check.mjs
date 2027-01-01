import { announcements, checkDeck, click, fontSize, has, setControl } from "./deck.mjs";

// Each choice of the reader survives a reload, and `Reset All` drops it.

const DECK = ".reveal";
const POINTER = ".revealjs-a11y-pointer";

const property = (selector, name) => (page) =>
  page.evaluate(
    ([target, key]) => document.querySelector(target).style.getPropertyValue(key),
    [selector, name],
  );

// Each row holds the setting, the value that the reader chooses, how to read
// the result, the expected result, and the announcement.
const SETTINGS = [
  [
    "high-contrast",
    "true",
    (page) => has(page, ".revealjs-a11y-high-contrast"),
    true,
    "High contrast mode enabled",
  ],
  [
    "link-highlight",
    "false",
    (page) => has(page, ".revealjs-a11y-link-highlight"),
    false,
    "Link underlines disabled",
  ],
  ["font-size", "80", fontSize, "80%", "Font size: 80%"],
  [
    "font-family",
    "1",
    property(DECK, "--a11y-font-override"),
    "'Fixture Serif', serif",
    "Font: Fixture Serif",
  ],
  ["line-height", "4", property(DECK, "--a11y-line-height"), "2", "Line height: 2.0"],
  [
    "letter-spacing",
    "3",
    property(DECK, "--a11y-letter-spacing"),
    "1.5px",
    "Letter spacing: +1.5px",
  ],
  [
    "word-spacing",
    "2",
    property(DECK, "--a11y-word-spacing"),
    "1px",
    "Word spacing: +1.0px",
  ],
  [
    "colour-overlay",
    "rgba(0, 100, 255, 0.1)",
    property(DECK, "--a11y-overlay-colour"),
    "rgba(0, 100, 255, 0.1)",
    "Colour overlay: Blue",
  ],
  [
    "visual-cue",
    "false",
    (page) => page.getAttribute("[data-setting='visual-cue']", "aria-checked"),
    "false",
    "Visual slide cue disabled",
  ],
  [
    "audio-cue",
    "false",
    (page) => page.getAttribute("[data-setting='audio-cue']", "aria-checked"),
    "false",
    "Audio slide cue disabled",
  ],
  [
    "transcript-print",
    "false",
    (page) => page.getAttribute("[data-setting='transcript-print']", "aria-checked"),
    "false",
    "Transcript excluded from print",
  ],
  [
    "pointer-indicator",
    "true",
    (page) => has(page, `${POINTER}:not([hidden])`),
    true,
    "Pointer indicator enabled",
  ],
  [
    "pointer-size",
    "60",
    property(POINTER, "--a11y-pointer-size"),
    "60px",
    "Pointer size: 60px",
  ],
  [
    "pointer-colour",
    "rgba(255, 0, 0, 0.3)",
    property(POINTER, "--a11y-pointer-colour"),
    "rgba(255, 0, 0, 0.3)",
    "Pointer colour: Red",
  ],
];

await checkDeck(async ({ check, open }) => {
  const page = await open();
  const first = {};
  for (const [setting, , read] of SETTINGS) first[setting] = await read(page);

  const messages = await announcements(page, async () => {
    for (const [setting, value] of SETTINGS) {
      const control = `[data-setting="${setting}"]`;
      if (await has(page, `${control}[role="switch"]`)) await click(page, control);
      else await setControl(page, setting, value);
    }
  });
  check(
    messages,
    SETTINGS.map((row) => row[4]),
    "each choice is announced",
  );

  await page.reload();
  await page.waitForFunction(() => window.Reveal?.isReady?.());
  for (const [setting, , read, expected] of SETTINGS) {
    check(await read(page), expected, `after a reload: ${setting}`);
  }

  await click(page, ".revealjs-a11y-menu-reset");
  for (const [setting, , read] of SETTINGS) {
    check(await read(page), first[setting], `after a reset: ${setting}`);
  }
});
