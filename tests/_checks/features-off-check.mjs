import { checkDeck, has, style } from "./deck.mjs";

const countTones = () => {
  window.tones = 0;
  const create = AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator = function () {
    window.tones += 1;
    return create.call(this);
  };
};

await checkDeck(async ({ check, open }) => {
  const page = await open({ init: countTones });
  check(await has(page, "#revealjs-a11y-menu"), false, "menu: no settings panel");
  check(await has(page, ".revealjs-a11y-pointer"), false, "pointer-indicator: no pointer");
  check(
    await has(page, ".revealjs-a11y-slide-change-indicator"),
    false,
    "slide-change-cue: no visual cue",
  );

  await page.keyboard.press("t");
  check(await has(page, ".revealjs-a11y-transcript"), false, "transcript: no overlay");

  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => window.tones > 0, null, { timeout: 5000 }).catch(() => {});
  check(await page.evaluate(() => window.tones), 1, "slide-change-cue: one tone");
  check(
    await has(page, ".revealjs-a11y-missing-alt"),
    false,
    "alt-text-warnings: off without the option",
  );

  const printed = await open({ query: "?print-pdf" });
  check(
    await printed.$$eval(".slides .transcript", (items) =>
      items.map((item) => item.textContent.trim()),
    ),
    ["Written by hand."],
    "print: only the transcript written by hand",
  );
  check(
    await style(printed, ".slides .transcript", "display"),
    "block",
    "print: the transcript written by hand shows",
  );
});
