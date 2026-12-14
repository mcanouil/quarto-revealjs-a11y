import { chromium } from "playwright";
import { serveDeck } from "./serve.mjs";

// Checks that the focused skip link stays inside a narrow window.
//
// A theme rule such as `.reveal a { position: relative }` outranks a rule on
// the skip link class alone, and then the centring of the link no longer
// applies. At 320 px, the width of WCAG 1.4.10, the link must sit inside the
// window when it has the focus.

const [target] = process.argv.slice(2);
if (!target) {
  console.error("Usage: node skip-link-check.mjs <html-file>");
  process.exit(2);
}

const WIDTH = 320;
const failures = [];

const { url, close } = await serveDeck(target);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: 568 } });
await page.goto(url);
await page.waitForFunction(() => window.Reveal?.isReady?.());
await page.keyboard.press("Tab");
const link = await page.evaluate(() => {
  const element = document.activeElement;
  const box = element.getBoundingClientRect();
  return {
    isSkipLink: element.classList.contains("revealjs-a11y-skip-link"),
    position: getComputedStyle(element).position,
    left: box.left,
    right: box.right,
  };
});
await browser.close();
await close();

if (!link.isSkipLink) {
  failures.push("the first Tab does not focus the skip link");
} else {
  if (link.position !== "absolute") {
    failures.push(`the skip link has position ${link.position}, not absolute`);
  }
  if (link.left < 0 || link.right > WIDTH) {
    failures.push(
      `the focused skip link spans ${link.left}px to ${link.right}px, outside the ${WIDTH}px window`,
    );
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  process.exit(1);
}
console.log("OK: the focused skip link stays inside a narrow window.");
