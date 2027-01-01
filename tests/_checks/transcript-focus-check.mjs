import { chromium } from "playwright";
import { serveDeck } from "./serve.mjs";

// Checks the focus trap of the transcript dialog. TESTING.md gives the reason.

const [target] = process.argv.slice(2);
if (!target) {
  console.error("Usage: node transcript-focus-check.mjs <html-file>");
  process.exit(2);
}

const CLOSE = "Close transcript";
// The last slide gets these links, so the last element of the dialog is a link
// and the links that Tab must skip come after it.
const LINKS = `
  <p><a href="#reachable">Reachable link</a></p>
  <p><a href="#last">Last link</a></p>
  <p style="display: none"><a href="#none">Undisplayed link</a></p>
  <p style="visibility: hidden"><a href="#invisible">Invisible link</a></p>
  <p><a href="#skipped" tabindex="-1">Skipped link</a></p>
`;
const EXPECTED = ["labelled link", "Reachable link", "Last link"];
const SKIPPED = ["Undisplayed link", "Invisible link", "Skipped link"];

const failures = [];

function check(condition, message) {
  if (!condition && !failures.includes(message)) failures.push(message);
}

const { url, close } = await serveDeck(target);
const browser = await chromium.launch();
const page = await browser.newPage();

function focused() {
  return page.evaluate(() => {
    const el = document.activeElement;
    return {
      inDialog: el.closest(".revealjs-a11y-transcript") !== null,
      name: el.getAttribute("aria-label") || el.textContent.trim(),
    };
  });
}

// Presses the key until the focus is back on the close button, where the
// dialog puts it first.
async function walk(key) {
  const names = [];
  for (let i = 0; i < 50; i += 1) {
    await page.keyboard.press(key);
    const stop = await focused();
    check(stop.inDialog, `${key}: the focus leaves the dialog, to "${stop.name}".`);
    if (stop.name === CLOSE) return names;
    names.push(stop.name);
  }
  check(false, `${key}: the focus does not come back to the close button.`);
  return names;
}

try {
  await page.goto(url);
  await page.waitForFunction(() => window.Reveal?.isReady?.());
  await page.evaluate((html) => {
    const slides = document.querySelectorAll(".reveal .slides section");
    slides[slides.length - 1].insertAdjacentHTML("beforeend", html);
  }, LINKS);
  await page.keyboard.press("t");
  await page.waitForSelector(".revealjs-a11y-transcript");

  const forward = await walk("Tab");
  const backward = await walk("Shift+Tab");
  console.log(`Tab: ${forward.join(" | ")}`);
  console.log(`Shift+Tab: ${backward.join(" | ")}`);

  for (const [key, names] of [["Tab", forward], ["Shift+Tab", backward]]) {
    for (const link of EXPECTED) {
      check(names.includes(link), `${key}: "${link}" is not reached.`);
    }
    for (const link of SKIPPED) {
      check(!names.includes(link), `${key}: "${link}" is reached.`);
    }
  }
  check(forward.at(-1) === "Last link", "Tab: the last stop is not the last link.");
  check(backward[0] === "Last link", "Shift+Tab: the close button does not wrap to the last link.");
  check(
    backward.join() === forward.toReversed().join(),
    "Shift+Tab does not give the stops of Tab in reverse order.",
  );
} finally {
  await browser.close();
  await close();
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  process.exit(1);
}
console.log("OK: Tab reaches each link of the transcript and stays in the dialog.");
