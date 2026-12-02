import { chromium } from "playwright";
import { serveDeck } from "./serve.mjs";

// Checks the `enabled` switch of the plugin.
//
// The project sets `revealjs-a11y: { enabled: true }`. A deck that sets
// `enabled: false` overrides it and gets nothing from the plugin: no class on
// the deck, no skip link, no settings panel, and no print rule that reaches a
// plain deck. A deck without the key starts the plugin.

const [enabledTarget, disabledTarget] = process.argv.slice(2);
if (!enabledTarget || !disabledTarget) {
  console.error(
    "Usage: node enabled-check.mjs <enabled-html-file> <disabled-html-file>",
  );
  process.exit(2);
}

const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

async function inspect(browser, target) {
  const { url, close } = await serveDeck(target);
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(url);
  await page.waitForFunction(() => window.Reveal?.isReady?.());
  const state = await page.evaluate(() => {
    const reveal = document.querySelector(".reveal");
    // A print rule of the plugin that selects the deck without the plugin class.
    const unscopedPrintRules = [];
    for (const sheet of document.styleSheets) {
      let rules;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const rule of rules) {
        if (
          rule instanceof CSSMediaRule &&
          rule.conditionText.includes("print") &&
          /\/a11y\.css/.test(sheet.href ?? "")
        ) {
          for (const inner of rule.cssRules) {
            for (const selector of inner.selectorText?.split(",") ?? []) {
              if (
                /(^|\s)\.reveal(?![\w-])/.test(selector.trim()) &&
                !selector.includes("revealjs-a11y")
              ) {
                unscopedPrintRules.push(selector.trim());
              }
            }
          }
        }
      }
    }
    return {
      hasClass: reveal.classList.contains("revealjs-a11y"),
      skipLinks: document.querySelectorAll(".revealjs-a11y-skip-link").length,
      menus: document.querySelectorAll("#revealjs-a11y-menu").length,
      landmarks: document.querySelectorAll(".slides section[role]").length,
      unscopedPrintRules,
    };
  });
  check(errors.length === 0, `${target}: page errors: ${errors.join("; ")}`);
  await page.close();
  await close();
  return state;
}

const browser = await chromium.launch();
const enabled = await inspect(browser, enabledTarget);
const disabled = await inspect(browser, disabledTarget);
await browser.close();

check(enabled.hasClass, "enabled deck: the deck lacks the plugin class");
check(enabled.skipLinks === 1, "enabled deck: expected one skip link");
check(enabled.menus === 1, "enabled deck: expected the settings panel");
check(
  enabled.unscopedPrintRules.length === 0,
  `a print rule reaches a deck without the plugin class: ${enabled.unscopedPrintRules.join(" | ")}`,
);

check(!disabled.hasClass, "disabled deck: the deck has the plugin class");
check(disabled.skipLinks === 0, "disabled deck: a skip link exists");
check(disabled.menus === 0, "disabled deck: the settings panel exists");
check(disabled.landmarks === 0, "disabled deck: a slide has a landmark role");

if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  process.exit(1);
}
console.log("OK: enabled switch behaves as expected.");
