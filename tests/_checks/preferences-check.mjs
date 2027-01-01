import { announcements, checkDeck, click, has, setControl } from "./deck.mjs";

// Each choice of the reader survives a reload, and `Reset All` drops it.

const CHOICES = {
  "high-contrast": "true",
  "link-highlight": "false",
  "font-size": "100",
  "font-family": "1",
  "line-height": "4",
  "letter-spacing": "3",
  "word-spacing": "2",
  "colour-overlay": "rgba(0, 100, 255, 0.1)",
  "visual-cue": "false",
  "audio-cue": "false",
  "pointer-indicator": "true",
  "pointer-size": "60",
  "pointer-colour": "rgba(255, 0, 0, 0.3)",
};

const DEFAULTS = {
  highContrast: false,
  linkHighlight: true,
  fontSize: "",
  font: "",
  lineHeight: "",
  letterSpacing: "",
  wordSpacing: "",
  overlay: "",
  visualCue: true,
  audioCue: true,
  pointer: false,
  pointerSize: "120px",
  pointerColour: "rgb(1, 2, 3)",
};

const CHOSEN = {
  highContrast: true,
  linkHighlight: false,
  fontSize: "100%",
  font: "'Fixture Serif', serif",
  lineHeight: "2",
  letterSpacing: "1.5px",
  wordSpacing: "1px",
  overlay: "rgba(0, 100, 255, 0.1)",
  visualCue: false,
  audioCue: false,
  pointer: true,
  pointerSize: "60px",
  pointerColour: "rgba(255, 0, 0, 0.3)",
};

const state = (page) =>
  page.evaluate(() => {
    const deck = document.querySelector(".reveal");
    const pointer = document.querySelector(".revealjs-a11y-pointer");
    const property = (element, name) => element.style.getPropertyValue(name);
    const isOn = (setting) =>
      document
        .querySelector(`[data-setting="${setting}"]`)
        .getAttribute("aria-checked") === "true";
    return {
      highContrast: document.documentElement.classList.contains(
        "revealjs-a11y-high-contrast",
      ),
      linkHighlight: deck.classList.contains("revealjs-a11y-link-highlight"),
      fontSize: document.querySelector(".slides").style.fontSize,
      font: property(deck, "--a11y-font-override"),
      lineHeight: property(deck, "--a11y-line-height"),
      letterSpacing: property(deck, "--a11y-letter-spacing"),
      wordSpacing: property(deck, "--a11y-word-spacing"),
      overlay: property(deck, "--a11y-overlay-colour"),
      visualCue: isOn("visual-cue"),
      audioCue: isOn("audio-cue"),
      pointer: !pointer.hidden,
      pointerSize: property(pointer, "--a11y-pointer-size"),
      pointerColour: property(pointer, "--a11y-pointer-colour"),
    };
  });

await checkDeck(async ({ check, open }) => {
  const page = await open();
  const compare = async (expected, when) => {
    const actual = await state(page);
    for (const [name, value] of Object.entries(expected)) {
      check(actual[name], value, `${when}: ${name}`);
    }
  };

  await compare(DEFAULTS, "first visit");

  const messages = await announcements(page, async () => {
    for (const [setting, value] of Object.entries(CHOICES)) {
      const isSwitch = await has(page, `[data-setting="${setting}"][role="switch"]`);
      if (isSwitch) await click(page, `[data-setting="${setting}"]`);
      else await setControl(page, setting, value);
    }
    await page.waitForTimeout(2500);
  });
  check(
    messages,
    [
      "High contrast mode enabled",
      "Link underlines disabled",
      "Font size: 100%",
      "Font: Fixture Serif",
      "Line height: 2.0",
      "Letter spacing: +1.5px",
      "Word spacing: +1.0px",
      "Colour overlay: Blue",
      "Visual slide cue disabled",
      "Audio slide cue disabled",
      "Pointer indicator enabled",
      "Pointer size: 60px",
      "Pointer colour: Red",
    ],
    "each choice is announced",
  );
  await compare(CHOSEN, "after the choice");

  await page.reload();
  await page.waitForFunction(() => window.Reveal?.isReady?.());
  await compare(CHOSEN, "after a reload");

  await click(page, ".revealjs-a11y-menu-reset");
  await compare(DEFAULTS, "after a reset");
});
