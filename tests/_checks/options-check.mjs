import { checkDeck, click, has, setControl, style } from "./deck.mjs";

const PANEL = "#revealjs-a11y-menu";
const POINTER = ".revealjs-a11y-pointer";

const fontSize = (page) =>
  page.evaluate(() => document.querySelector(".slides").style.fontSize);

const transcripts = (page) =>
  page.$$eval(".slides section > .transcript", (items) =>
    items.map((item) => item.textContent.trim()),
  );

await checkDeck(async ({ check, open }) => {
  const page = await open();
  await page.evaluate(() => window.Reveal.slide(1));
  check(
    await page.$$eval(".revealjs-a11y-missing-alt", (images) => images.length),
    1,
    "alt-text-warnings: one image is marked",
  );
  check(
    await page.$$eval(".revealjs-a11y-missing-alt-label", (labels) =>
      labels.map((label) => label.textContent),
    ),
    ["Missing alt text"],
    "alt-text-warnings: one label",
  );

  await page.keyboard.press("Equal");
  check(await fontSize(page), "120%", "font-size-step");
  await page.keyboard.press("Equal");
  check(await fontSize(page), "130%", "font-size-max");
  for (let i = 0; i < 4; i += 1) await page.keyboard.press("Minus");
  check(await fontSize(page), "60%", "font-size-min");

  check(
    await page.$$eval("[data-setting='font-family'] option", (options) =>
      options.map((option) => option.textContent),
    ),
    ["Default", "Fixture Serif"],
    "font-families: the list replaces the built-in one",
  );
  await setControl(page, "font-family", "1");
  check(
    await style(page, "#images h2", "font-family"),
    '"Fixture Serif", serif',
    "font-families: value",
  );
  check(
    await has(page, "link[href='data:text/css,']"),
    true,
    "font-families: url",
  );

  await page.keyboard.press("y");
  check(await style(page, POINTER, "width"), "120px", "pointer-indicator: size");
  check(
    await style(page, POINTER, "background-color"),
    "rgb(1, 2, 3)",
    "pointer-indicator: color",
  );
  check(await style(page, POINTER, "display"), "block", "pointer-indicator: shortcut");

  await page.keyboard.press("a");
  check(await page.getAttribute(PANEL, "aria-hidden"), "true", "menu: no default shortcut");
  await page.keyboard.press("x");
  check(await page.getAttribute(PANEL, "aria-hidden"), "false", "menu: shortcut");
  check(await style(page, PANEL, "left"), "0px", "menu: position");

  check(await has(page, "[data-setting='visual-cue']"), true, "slide-change-cue: visual");
  check(await has(page, "[data-setting='audio-cue']"), true, "slide-change-cue: audio");

  await click(page, ".revealjs-a11y-menu-action");
  check(
    await page.$$eval(".revealjs-a11y-transcript article", (slides) =>
      slides.at(-1).textContent.replace(/\s+/g, " ").trim(),
    ),
    "Written transcript In the transcript.",
    "transcript: a written one replaces the slide",
  );

  const printed = await open({
    query: "?print-pdf",
    stored: { "high-contrast": "true", "link-highlight": "false", "font-size": "130" },
  });
  const text = await transcripts(printed);
  check(text.length, 3, "print: each slide has a transcript");
  check(text.at(-1), "In the transcript.", "print: a written transcript stays");
  check(
    await style(printed, ".slides .transcript", "display"),
    "block",
    "print: the transcript shows",
  );
  check(
    await has(printed, ".revealjs-a11y-high-contrast"),
    false,
    "print: the stored high contrast is ignored",
  );
  check(
    await style(printed, "#images a", "text-decoration-line"),
    "none",
    "print: the stored link highlight applies",
  );
  check(await fontSize(printed), "", "print: the stored font size is ignored");
  check(
    await has(printed, ".slides section[role='region']"),
    true,
    "print: the slides keep their landmarks",
  );
  for (const selector of [
    ".revealjs-a11y-skip-link",
    PANEL,
    POINTER,
    ".revealjs-a11y-slide-change-indicator",
    ".revealjs-a11y-focus-indicators",
  ]) {
    check(await has(printed, selector), false, `print: no ${selector}`);
  }
});
