import { checkDeck, has } from "./deck.mjs";

await checkDeck(async ({ check, open }) => {
  const page = await open();
  check(await has(page, ".reveal.revealjs-a11y"), false, "no plugin class");
  check(await has(page, ".revealjs-a11y-skip-link"), false, "no skip link");
  check(await has(page, "#revealjs-a11y-menu"), false, "no settings panel");
  check(await has(page, ".slides section[role]"), false, "no slide landmark");

  const unscopedRules = await page.evaluate(() => {
    const selectors = (rules) =>
      [...rules].flatMap((rule) => [
        ...(rule.selectorText?.split(",") ?? []),
        ...(rule.cssRules ? selectors(rule.cssRules) : []),
      ]);
    return [...document.styleSheets]
      .filter((sheet) => /\/a11y\.css/.test(sheet.href ?? ""))
      .flatMap((sheet) => selectors(sheet.cssRules))
      .map((selector) => selector.trim())
      .filter(
        (selector) =>
          /(^|\s)\.reveal(?![\w-])/.test(selector) && !selector.includes("revealjs-a11y"),
      );
  });
  check(unscopedRules, [], "no rule of the stylesheet reaches the deck");
});
