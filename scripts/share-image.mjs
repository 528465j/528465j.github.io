// Draws public/og.png, the picture shown when someone shares a link, from the built home page.
// Run it after a build whenever the name, the title or the look changes: npm run share-image
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { chrome } from "./chrome.mjs";

const dist = new URL("../dist", import.meta.url).pathname;
const type = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const browser = await chrome();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light", reducedMotion: "reduce" });
await page.route("**/*", async (route) => {
  const path = new URL(route.request().url()).pathname;
  const file = path.endsWith("/") ? path + "index.html" : path;
  try {
    await route.fulfill({ body: await readFile(join(dist, file)), contentType: type[extname(file)] ?? "application/octet-stream" });
  } catch {
    await route.fulfill({ status: 404, body: "" });
  }
});
await page.goto("http://site.test/", { waitUntil: "networkidle" });
await page.addStyleTag({
  content: `
    .top, .pull, .hero__facts, .start__say, .ways__here, .ways__ask svg, .ways ol > li:not(:first-child), .ways ol > li::before, .ways ol > li::after, .ways__ask::before, .work, .band, .foot { display: none !important; }
    .hero { padding: 26px 56px 0; }
    .hero h1 { font-size: 150px; }
    .hero__title { margin-top: 16px; font-size: 38px; }
    .start { position: absolute; inset: 250px 0 0; display: block; padding: 30px 56px 34px; background: var(--blue); }
    .ways { height: 100%; padding: 32px 34px; }
    .ways ol > li { padding: 0; }
    .ways__ask b { font-size: 46px; line-height: 1.1; }
    .ways__ask > span { margin-top: 4px; font-size: 26px; }
    .ways ul { grid-template-columns: 1.12fr 1.02fr 1.14fr 1.04fr 1.04fr; gap: 0 18px; margin-top: 34px; }
    .ways ul a { gap: 14px; padding: 0; font-size: 24px; }
    .ways__count { flex-wrap: wrap; gap: 6px; }
    .ways__count i { width: 26px; height: 26px; }
    .ways__count small { margin-left: 5px; font-size: 28px; line-height: 26px; }`,
});
// On the page this answers a question. Here it has to stand on its own.
await page.evaluate(() => {
  const ask = document.querySelector(".ways__ask");
  ask.querySelector("b").textContent = `${parseInt(ask.querySelector("span").textContent.split(":")[1])} milestones you can open and test`;
  ask.querySelector("span").textContent = "Each page has a demo you can change or try to break";
});
await page.waitForTimeout(300);
await page.screenshot({ path: new URL("../public/og.png", import.meta.url).pathname });
await browser.close();
console.log("Drew public/og.png");
