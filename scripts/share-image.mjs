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
    .top, .pull, .hero__facts, .start__say, .work, .band, .foot, .days, .marks__of, .marks, .sorted__say { display: none !important; }
    .hero { padding: 26px 56px 0; }
    .hero h1 { font-size: 150px; }
    .hero__title { margin-top: 16px; font-size: 38px; }
    .start { position: absolute; inset: 250px 0 0; display: block; padding: 30px 56px 34px; background: var(--blue); }
    .sorted { height: 100%; padding: 20px 24px 24px; }
    .sorted__on b { font-size: 33px; }
    .sorted__on span { font-size: 21px; }
    .pens { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 4px; margin-top: 16px; }
    .pen { grid-column: auto !important; padding: 14px 16px; }
    .pen p { font-size: 18px; }
    .pen :is(b, em) { font-size: 27px; }
    .pen span { flex: 1 1 100%; min-height: 2.7em; }
    .pen > div { gap: 7px; margin-top: 12px; }
    .pen > div i { width: 28px; height: 28px; border-width: 4px; }`,
});
// The card asks the question that the page asks beside it
await page.evaluate(() => (document.querySelector(".sorted__on b").textContent = `${document.querySelector(".beats p").textContent.split("?")[0]}?`));
await page.waitForTimeout(300);
await page.screenshot({ path: new URL("../public/og.png", import.meta.url).pathname });
await browser.close();
console.log("Drew public/og.png");
