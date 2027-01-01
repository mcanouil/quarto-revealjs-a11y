import { announcements, checkDeck, fontSize, has, style, texts } from "./deck.mjs";

// Checks a deck that sets no option, or, with `off`, a deck that turns each
// option off.

const on = process.argv[3] !== "off";

const slideTo = (page, id) =>
  page.evaluate((target) => {
    const slides = [...document.querySelectorAll(".slides > section")];
    window.Reveal.slide(slides.findIndex((slide) => slide.id === target));
  }, id);

const RESTRICTED =
  "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no";
const ZOOMABLE = "width=device-width, initial-scale=1.0";

const restrictZoom = (page) =>
  page.route("**/*.html", async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /(<meta name="viewport" content=")[^"]*/,
      `$1${RESTRICTED}`,
    );
    await route.fulfill({ response, body });
  });

await checkDeck(async ({ check, open }) => {
  const page = await open({ prepare: restrictZoom });

  check(await has(page, ".revealjs-a11y-skip-link"), on, "skip-navigation");
  check(
    await page.getAttribute("meta[name=viewport]", "content"),
    on ? ZOOMABLE : RESTRICTED,
    "viewport-zoom",
  );
  check(await has(page, ".slides section[role='region']"), on, "slide-landmarks");
  check(await has(page, ".revealjs-a11y-high-contrast"), false, "high-contrast");
  check(await has(page, ".revealjs-a11y-pointer"), false, "pointer-indicator");
  check(
    await has(page, ".revealjs-a11y-slide-change-indicator"),
    on,
    "slide-change-cue, visual",
  );
  check(await has(page, "[data-setting='audio-cue']"), false, "slide-change-cue, audio");
  check(await has(page, "[data-setting='line-height']"), on, "text-spacing, line height");
  check(
    await has(page, "[data-setting='letter-spacing']"),
    on,
    "text-spacing, letter spacing",
  );
  check(await has(page, "[data-setting='word-spacing']"), on, "text-spacing, word spacing");
  check(
    await texts(page, "[data-setting='font-family'] option"),
    on
      ? [
          "Default",
          "System Sans",
          "System Serif",
          "System Mono",
          "Atkinson Hyperlegible",
          "Lexend",
          "OpenDyslexic",
        ]
      : [],
    "font-selection",
  );

  check(
    await announcements(page, () => slideTo(page, "text-and-links")),
    on ? ["Slide 2 of 12: Text and links"] : [],
    "announce-slide-numbers",
  );
  check(await has(page, ".revealjs-a11y-missing-alt"), false, "alt-text-warnings");
  check(
    await style(page, "#text-and-links a", "text-decoration-line"),
    on ? "underline" : "none",
    "link-highlight",
  );
  await page.keyboard.press("Tab");
  await page.focus("#text-and-links a");
  check(
    (await style(page, "#text-and-links a", "outline-width")) === "3px",
    on,
    "focus-indicators",
  );
  check(
    (await announcements(page, () => slideTo(page, "language-change"))).filter((text) =>
      text.startsWith("Language"),
    ),
    on ? ["Language: French"] : [],
    "announce-language-changes",
  );
  await announcements(page, () => slideTo(page, "fragments"));
  check(
    await announcements(page, () => page.evaluate(() => window.Reveal.nextFragment())),
    on ? ["First step."] : [],
    "announce-fragments, shown",
  );
  check(
    await announcements(page, () => page.evaluate(() => window.Reveal.prevFragment())),
    on ? ["Hidden: First step."] : [],
    "announce-fragments, hidden",
  );
  if (on) {
    const step = ["Second step, first part.", "Second step, second part."];
    await announcements(page, () => page.evaluate(() => window.Reveal.nextFragment()));
    check(
      await announcements(page, () => page.evaluate(() => window.Reveal.nextFragment())),
      step,
      "announce-fragments, two shown together",
    );
    check(
      await announcements(page, () => page.evaluate(() => window.Reveal.prevFragment())),
      step.map((text) => `Hidden: ${text}`),
      "announce-fragments, two hidden together",
    );
    const last = () => {
      const { h } = window.Reveal.getIndices(
        window.Reveal.getSlides().at(-1),
      );
      window.Reveal.slide(h, 2);
    };
    check(
      (await announcements(page, () => page.evaluate(last)))[0],
      "Slide 12 of 12, sub-slide 3: Second vertical slide",
      "announce-slide-numbers, the last slide of a vertical stack",
    );
  }

  check(
    await page.$$eval("[data-setting='font-size']", (ranges) =>
      ranges.map((range) => [range.min, range.max]),
    ),
    on ? [["50", "200"]] : [],
    "font-size-min and font-size-max",
  );
  await page.keyboard.press("Equal");
  check(await fontSize(page), on ? "110%" : "", "font-size-controls, +");
  await page.keyboard.press("0");
  check(await fontSize(page), on ? "100%" : "", "font-size-controls, 0");
  await page.keyboard.press("Minus");
  check(await fontSize(page), on ? "90%" : "", "font-size-controls, -");

  check(
    await page.evaluate(() => document.querySelector(".slide-menu-wrapper").inert),
    on,
    "slide-menu-a11y",
  );
  check(
    await page.getAttribute("nav.slide-menu", "aria-label"),
    on ? "Slide navigation menu" : null,
    "slide-menu-a11y, label",
  );

  await page.keyboard.press("t");
  check(
    (await texts(page, ".revealjs-a11y-transcript h2")).slice(0, 2),
    on ? ["Accessibility fixture", "Text and links"] : [],
    "transcript",
  );

  const local = await open({ stored: { "local-font": "Papyrus", "font-family": "-1" } });
  check(
    await has(local, ".revealjs-a11y-font-override"),
    on,
    "font-selection, a stored local font",
  );

  const calm = await open({ query: "?transition=fade", reducedMotion: "reduce" });
  check(
    await calm.evaluate(() => window.Reveal.getConfig().transition),
    on ? "none" : "fade",
    "reduced-motion",
  );

  const printed = await open({ query: "?print-pdf" });
  check(await has(printed, ".slides .transcript"), false, "transcript, print");
  const chosen = await open({
    query: "?print-pdf",
    stored: { "transcript-print": "true" },
  });
  check(
    await has(chosen, ".slides .transcript"),
    on,
    "transcript, print chosen by the reader",
  );
});
