import { checkDeck, has, style } from "./deck.mjs";

const keepWarnings = () => {
  window.warnings = [];
  const warn = console.warn;
  console.warn = (...parts) => {
    window.warnings.push(parts.join(" "));
    warn(...parts);
  };
};

await checkDeck(async ({ check, open }) => {
  const page = await open({ init: keepWarnings });
  check(
    await page.evaluate(() =>
      window.warnings.filter((text) => text.startsWith("[revealjs-a11y]")),
    ),
    [
      "[revealjs-a11y] pointer-indicator.size 5000 is out of range [16, 800]. Clamped to 800px.",
      '[revealjs-a11y] pointer-indicator.colour "not-a-colour" is not a valid CSS colour. Falling back to default.',
    ],
    "pointer-indicator: a warning for each invalid value",
  );
  await page.keyboard.press("p");
  check(
    await style(page, ".revealjs-a11y-pointer", "width"),
    "800px",
    "pointer-indicator: the size is clamped",
  );
  check(
    await style(page, ".revealjs-a11y-pointer", "background-color"),
    "rgba(74, 144, 217, 0.4)",
    "pointer-indicator: the default colour",
  );

  await page.keyboard.press("Equal");
  check(
    await page.evaluate(() => document.querySelector(".slides").style.fontSize),
    "101%",
    "font-size-step: raised to 1",
  );
  check(await has(page, "#revealjs-a11y-menu"), false, "menu: no settings panel");
});
