import { checkDeck, style } from "./deck.mjs";

await checkDeck(async ({ check, open }) => {
  const page = await open();
  check(
    await page.$$eval("[data-setting='font-family'] option", (options) => options.length),
    7,
    "font-families: a value that is not a list gives the built-in list",
  );
  await page.keyboard.press("6");
  check(
    await style(page, ".revealjs-a11y-pointer", "display"),
    "block",
    "pointer-indicator: a digit is a shortcut",
  );
  await page.keyboard.press("5");
  check(
    await page.getAttribute("#revealjs-a11y-menu", "aria-hidden"),
    "false",
    "menu: a digit is a shortcut",
  );
});
