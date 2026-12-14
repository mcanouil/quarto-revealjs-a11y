import { chromium } from "playwright";
import { serveDeck } from "./serve.mjs";

// Checks the focused skip link in a 320 px window, the width of WCAG 1.4.10.
// TESTING.md gives the reason.

const [target] = process.argv.slice(2);
if (!target) {
  console.error("Usage: node skip-link-check.mjs <html-file>");
  process.exit(2);
}

const WIDTH = 320;
const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

async function focusSkipLink(browser, url, reducedMotion) {
  const page = await browser.newPage({
    viewport: { width: WIDTH, height: 568 },
    reducedMotion,
  });
  await page.goto(url);
  await page.waitForFunction(() => window.Reveal?.isReady?.());
  await page.keyboard.press("Tab");
  const link = await page.evaluate(() => {
    const element = document.activeElement;
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      isSkipLink: element.classList.contains("revealjs-a11y-skip-link"),
      position: style.position,
      transition: style.transitionDuration,
      left: box.left,
      right: box.right,
    };
  });
  await page.close();
  return link;
}

const { url, close } = await serveDeck(target);
const browser = await chromium.launch();
let link;
let still;
try {
  link = await focusSkipLink(browser, url, "no-preference");
  still = await focusSkipLink(browser, url, "reduce");
} finally {
  await browser.close();
  await close();
}

check(link.isSkipLink, "the first Tab does not focus the skip link");
check(still.isSkipLink, "under reduced motion, the first Tab does not focus the skip link");
if (link.isSkipLink && still.isSkipLink) {
  check(link.position === "absolute", `the skip link has position ${link.position}, not absolute`);
  check(
    link.left >= 0 && link.right <= WIDTH,
    `the focused skip link spans ${link.left}px to ${link.right}px, outside the ${WIDTH}px window`,
  );
  check(
    still.transition === "0s",
    `under reduced motion, the skip link still has a transition of ${still.transition}`,
  );
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  process.exit(1);
}
console.log("OK: the focused skip link stays inside a narrow window.");
