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
    .top, .hero__facts, .work-line, .after, .work, .band, .foot { display: none !important; }
    .hero { padding: 30px 56px 0; }
    .hero h1 { font-size: 150px; }
    .hero__title { margin-top: 18px; font-size: 38px; }
    .stage { position: absolute; inset: 262px 0 0; padding-top: 28px; }
    .stage .in { padding-inline: 56px; }
    .say { font-size: 32px; line-height: 1.44; }
    .tape { --th: 172px; margin-top: 14px; }`,
});
await page.evaluate(() => dispatchEvent(new Event("resize")));
await page.waitForTimeout(300);
await page.screenshot({ path: new URL("../public/og.png", import.meta.url).pathname });
await browser.close();
console.log("Drew public/og.png");
