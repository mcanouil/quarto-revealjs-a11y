import { chromium } from "playwright";
import { serveDeck } from "./serve.mjs";

/**
 * Open the deck named on the command line, and report each check as a TAP line.
 *
 * @param {(tools: {check: Function, open: Function}) => Promise<void>} run
 */
export async function checkDeck(run) {
  const target = process.argv[2];
  if (!target) {
    console.log("Bail out! Usage: node <check>.mjs <html-file>");
    process.exit(2);
  }

  const { url, close } = await serveDeck(target);
  const browser = await chromium.launch();

  const check = (actual, expected, name) => {
    const passed = JSON.stringify(actual) === JSON.stringify(expected);
    const detail = passed
      ? ""
      : ` (got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)})`;
    console.log(`${passed ? "ok" : "not ok"} - ${name}${detail}`);
  };

  const open = async ({ query = "", stored = {}, prepare, ...options } = {}) => {
    const context = await browser.newContext({ locale: "en-GB", ...options });
    const page = await context.newPage();
    page.on("pageerror", (error) => check(error.message, null, "no page error"));
    // Only axe-check.mjs reads the scan, which changes `inert` while it runs.
    await page.route("**/quarto-axe/**", (route) => route.abort());
    await page.addInitScript((entries) => {
      for (const [key, value] of Object.entries(entries)) {
        localStorage.setItem(`revealjs-a11y-${key}`, value);
      }
    }, stored);
    await prepare?.(page);
    await page.goto(url + query);
    await page.waitForFunction(() => window.Reveal?.isReady?.());
    if (query.includes("print-pdf")) {
      await page.waitForSelector(".slides .pdf-page", { state: "attached" });
    }
    return page;
  };

  try {
    await run({ check, open });
  } catch (error) {
    console.log(`Bail out! ${error.message.split("\n")[0]}`);
    console.error(error);
    process.exitCode = 1;
  } finally {
    await browser.close();
    close();
  }
}

const QUIET_MS = 500;

/**
 * What the plugin announces while `act` runs, and until it stays quiet.
 *
 * @returns {Promise<string[]>}
 */
export async function announcements(page, act) {
  await page.evaluate(() => {
    window.announced = [];
    window.announcedAt = performance.now();
    window.announcedObserver?.disconnect();
    window.announcedObserver = new MutationObserver(() => {
      const text = document.querySelector(".revealjs-a11y-status")?.textContent;
      if (text && text !== window.announced.at(-1)) {
        window.announced.push(text);
        window.announcedAt = performance.now();
      }
    });
    window.announcedObserver.observe(document.body, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
  await act();
  await page.evaluate(() => {
    window.announcedAt = performance.now();
  });
  await page.waitForFunction(
    (quiet) => performance.now() - window.announcedAt > quiet,
    QUIET_MS,
  );
  return page.evaluate(() => window.announced);
}

/** Set the value of a control of the settings panel, as a reader does. */
export function setControl(page, setting, value) {
  return page.evaluate(
    ([name, next]) => {
      const control = document.querySelector(`[data-setting="${name}"]`);
      control.value = next;
      control.dispatchEvent(
        new Event(control.tagName === "SELECT" ? "change" : "input"),
      );
    },
    [setting, value],
  );
}

/** Click an element without waiting for the panel to slide in. */
export function click(page, selector) {
  return page.evaluate((target) => document.querySelector(target).click(), selector);
}

/** @returns {Promise<boolean>} Whether the page holds the element. */
export function has(page, selector) {
  return page.evaluate((target) => document.querySelector(target) !== null, selector);
}

/** @returns {Promise<string>} A computed style of an element. */
export function style(page, selector, property) {
  return page.evaluate(
    ([target, name]) =>
      getComputedStyle(document.querySelector(target)).getPropertyValue(name),
    [selector, property],
  );
}

/** @returns {Promise<string[]>} The text of each element. */
export function texts(page, selector) {
  return page.$$eval(selector, (elements) =>
    elements.map((element) => element.textContent.trim()),
  );
}

/** @returns {Promise<string>} The font size that the plugin sets on the slides. */
export function fontSize(page) {
  return page.evaluate(() => document.querySelector(".slides").style.fontSize);
}
