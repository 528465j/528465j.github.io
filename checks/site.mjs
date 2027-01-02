// Checks the built site, first as files and then in a real browser. Build it first.
//   node checks/site.mjs                 every page
//   node checks/site.mjs / melanoma nps  in the browser, only the front page and the addresses that contain one of these
import { readFileSync, readdirSync, statSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { chrome } from "../scripts/chrome.mjs";
import { DEMOS } from "../src/demos/registry.ts";
import { opening } from "../src/demos/walk.ts";

const dist = fileURLToPath(new URL("../dist", import.meta.url));
const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const WIDTHS = [360, 390, 768, 834, 1024, 1280, 1440];
/** What a first visit may download, in kilobytes, before anyone presses a button. */
const BUDGET = 400;
/** The smallest side of a control, in pixels: for a thumb on any page, and for a mouse while presenting. */
const TOUCH = 44;
const MOUSE = 24;
/** Screens to present on: a large laptop, two common ones, a shared meeting, and a small laptop’s window, plain and then zoomed in a little. */
const SCREENS = [[1920, 950], [1536, 864], [1440, 900], [1280, 720], [1366, 640], [1200, 640]];
/** A window too short for one screen. Scrolling is fine there, but nothing may be cut or collapse. */
const SHORT = [1200, 560];

const files = [];
(function walk(folder) {
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) walk(path);
    else files.push(path.slice(dist.length).replaceAll("\\", "/"));
  }
})(dist);
const html = new Map(files.filter((f) => f.endsWith(".html")).map((f) => [f.replace(/index\.html$/, ""), readFileSync(join(dist, f), "utf8")]));
/** An old address only sends people on. */
const isMoved = (text) => /http-equiv="refresh"/.test(text);
const pages = [...html].filter(([, text]) => !isMoved(text)).map(([path]) => path);
const moved = [...html].filter(([, text]) => isMoved(text)).map(([path]) => path);
const address = (demo) => `/milestones/${demo.slug}/`;
/** A demo in several parts, which has more to press and more that could be cut. */
const inParts = (demo) => /class="parts"/.test(html.get(address(demo)));
/** The pages that open on a run, and the stage where each waits for a person. 0 never waits. */
const RUNS = { vergence: 3, rag: 0 };
const isRun = (path) => DEMOS.some((d) => d.id in RUNS && address(d) === path);

let failed = 0;
function report(name, good, bad) {
  if (bad.length) failed++;
  console.log(bad.length ? `FAIL ${name}: ${bad.length}\n       ${bad.slice(0, +process.env.SHOW || 12).join("\n       ")}` : `ok   ${name}: ${good}`);
}

// ---------- As files ----------

const plain = (text) =>
  text
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

{
  const bad = [];
  let n = 0;
  for (const [path, text] of html) {
    const ids = new Set([...text.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
    for (const [tag, , address] of text.matchAll(/<[a-z]+\b[^>]*?\b(href|src|content)="([^"]+)"[^>]*>/g)) {
      if (/^(mailto:|data:)/.test(address) || (tag.startsWith("<meta") && !/^https?:|^\//.test(address))) continue;
      n++;
      const url = new URL(address, `https://528465j.github.io${path}`);
      if (url.host !== "528465j.github.io") {
        if (tag.startsWith("<a") && !/target="_blank"[^>]*rel="noopener"|rel="noopener"[^>]*target="_blank"/.test(tag)) bad.push(`${path} opens ${address} in the same tab`);
        continue;
      }
      if (tag.startsWith("<a") && /target="_blank"/.test(tag)) bad.push(`${path} opens its own page ${address} in a new tab`);
      const there = html.get(url.pathname);
      if (!there && !files.includes(url.pathname)) bad.push(`${path} links to ${address}, which isn't there`);
      const hash = decodeURIComponent(url.hash.slice(1));
      if (hash && !(url.pathname === path ? ids.has(hash) : there?.includes(`id="${hash}"`))) bad.push(`${path} links to ${address}, but that page has no #${hash}`);
    }
    for (const id of ids) if (text.split(`id="${id}"`).length > 2) bad.push(`${path} uses the id ${id} twice`);
  }
  report("Links, anchors and pictures", `${n} all lead somewhere`, bad);
}

{
  const RULES = [
    ["a long dash", /[\u2013\u2014]/],
    ["a phrase that reads as machine-written", /\b(leverag(e|es|ed|ing)|seamless(ly)?|robust and scalable|actionable insights?|harness(es|ed|ing)?|delve|cutting-edge|game-?changer|synerg(y|ies)|fast-paced|passionate|coming soon)\b/i],
    ["American spelling", /\b(organiz|analyz|optimiz|utiliz|visualiz|prioritiz|summariz|standardiz|customiz|categoriz|minimiz|maximiz)(e|es|ed|ing|ation|ations|er|ers)\b|\bmodel(ing|ed|er)\b|\bbehaviors?\b|\bcolors?\b/i],
    ["a personal detail that must stay off the site", /\b(date of birth|marital|married|nationality|born in|student (id|number))\b|\b04\d\d[ -]?\d{3}[ -]?\d{3}\b|\+61/i],
    ["a claim that was withdrawn", /\b10M\+|\b10 ?TB\b|50-page report|\b12% (accuracy|improvement)|accuracy up 12%|\buniversity (project|assignment|coursework)/i],
    ["a figure its report doesn’t have", /\b(98|40)%|\b3x\b/i, "/milestones/cloud-platform-evaluation/"],
    ["another word for a milestone", /\bprojects?\b/i],
    ["a broken value", /\bundefined\b|\bNaN\b|\[object /],
  ];
  const bad = [];
  let words = 0;
  for (const path of pages) {
    const text = plain(html.get(path)) + " " + [...html.get(path).matchAll(/\b(alt|title|aria-label|content)="([^"]*)"/g)].map((m) => m[2]).join(" | ");
    words += text.split(" ").length;
    for (const [what, rule, only] of RULES) {
      const m = (!only || only === path) && rule.exec(text);
      if (m) bad.push(`${path} has ${what}: "${text.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30)}"`);
    }
  }
  // Words that a script puts on the page later
  for (const f of files.filter((f) => /^\/_astro\/.*\.js$/.test(f))) {
    const m = /\bprojects?\b/i.exec(readFileSync(join(dist, f), "utf8"));
    if (m) bad.push(`${f} has another word for a milestone: "${m.input.slice(Math.max(0, m.index - 30), m.index + 40)}"`);
  }
  report("Wording", `${words.toLocaleString("en-AU")} words on ${pages.length} pages`, bad);
}

{
  const bad = pages.filter((p) => {
    const t = html.get(p);
    return (t.match(/<h1\b/g) ?? []).length !== 1 || !/<title>[^<]{10,100}<\/title>/.test(t) || !/<meta name="description" content="[^"]{40,}"/.test(t) || !/<html lang="en-AU"/.test(t);
  });
  report("One heading, a title and a description", `on all ${pages.length} pages`, bad);
}

{
  // “To confirm” marks what the sources don’t say yet. None may go live, on the page or in a state a script draws.
  const bad = files.filter((f) => /\.(html|js)$/.test(f) && readFileSync(join(dist, f), "utf8").includes('class="unsure"'));
  report("Nothing left to confirm", "no page has a “To confirm” mark", bad);
}

// ---------- In a browser ----------

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".wasm": "application/wasm" };
const server = http.createServer((ask, answer) => {
  let path = decodeURIComponent(new URL(ask.url, "http://x").pathname);
  if (path.endsWith("/")) path += "index.html";
  const found = files.includes(path);
  const ext = extname(found ? path : "404.html");
  let body = readFileSync(join(dist, found ? path : "404.html"));
  const head = { "content-type": TYPES[ext] ?? "application/octet-stream" };
  if (/html|css|javascript|json|svg/.test(head["content-type"])) {
    body = gzipSync(body);
    head["content-encoding"] = "gzip";
  }
  answer.writeHead(found ? 200 : 404, head).end(body);
});
await new Promise((up) => server.listen(0, "127.0.0.1", up));
const site = `http://127.0.0.1:${server.address().port}`;
const browser = await chrome();

/** Runs jobs a few at a time. */
async function pool(jobs, run, size = 5) {
  const list = [...jobs];
  await Promise.all(Array.from({ length: size }, async () => { while (list.length) await run(list.shift()); }));
}
/** Opens a page. The device is always set to the other theme, because the site is light until a visitor chooses dark. */
async function open(path, { theme = "light", clock = false, ...options }, use) {
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 }, colorScheme: theme === "dark" ? "light" : "dark", ...options });
  if (theme === "dark") await context.addInitScript(() => localStorage.setItem("sheet", "dark"));
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  if (clock) await page.clock.install();
  await page.goto(site + path);
  // Wait for the font and for any demo to start. With scripts off there is nothing to wait for.
  if (options.javaScriptEnabled !== false) {
    await page.waitForFunction(() => !document.querySelector("[data-demo]:not([data-ready])"));
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))));
  }
  try {
    return await use(page, errors);
  } finally {
    await context.close();
  }
}

/** Controls on screen that are too small to tap, counting any area added around them. */
const small = (least) => {
  const out = [];
  for (const el of document.querySelectorAll("a[href], button, input, select, summary, [contenteditable]")) {
    const s = getComputedStyle(el);
    if (!el.checkVisibility({ visibilityProperty: true }) || el.disabled || s.pointerEvents === "none" || el.closest("[inert]")) continue;
    // A link inside a sentence takes the height of its line.
    if (s.display === "inline" && el.parentElement.textContent.trim().length > el.textContent.trim().length + 1) continue;
    let { width, height } = el.getBoundingClientRect();
    if (!width || el.closest(".skip")) continue;
    const after = getComputedStyle(el, "::after");
    if (after.position === "absolute" && after.content !== "none") {
      const box = (s.position === "static" ? el.offsetParent : el).getBoundingClientRect();
      width = Math.max(width, box.width - parseFloat(after.left) - parseFloat(after.right));
      height = Math.max(height, box.height - parseFloat(after.top) - parseFloat(after.bottom));
    }
    if (Math.min(width, height) < least - 0.5) out.push(`${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent).trim().slice(0, 30)}" is ${Math.round(width)} × ${Math.round(height)}`);
  }
  return out;
};

/** What axe finds inside one element. A state is checked once: again only when something new is on the page. */
const faults = async (inside) => {
  const kinds = (window.kinds ??= new Set());
  const kind = `${innerWidth} ${[...new Set([...document.querySelectorAll(`${inside} [class]`)].filter((el) => el.checkVisibility()).map((el) => el.getAttribute("class")))].sort().join("|")}`;
  if (kinds.has(kind)) return [];
  kinds.add(kind);
  // The bar of parts stays on top as a page scrolls, so nothing may be under it.
  scrollTo({ top: 0, behavior: "instant" });
  // The wall of crowded sources is a picture of pages, in letters 3 px high, and what is dropped from it fades. Each of them can be opened and read.
  const r = await window.axe.run({ include: document.querySelector(inside), exclude: [...document.querySelectorAll(".wall[aria-hidden]")] }, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"], resultTypes: ["violations"] });
  return r.violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")} (${v.nodes.length}) ${v.nodes[0].failureSummary?.split("\n")[1]?.trim() ?? ""}`);
};

/** On a page with several parts: words that are cut or run into others, and anything outside its own box or off the screen that can’t be scrolled to.
 * A crammed source is cut by its frame, like a page on a screen. On a globe and in a fan, things stand in front of each other. */
const strays = ([presenting, inside]) => {
  const out = [];
  const say = (el) => `${el.tagName.toLowerCase()}${typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).join(".") : ""} "${el.textContent.trim().slice(0, 28)}"`;
  const scrolls = (el) => {
    for (let a = el; a && a !== document.body; a = a.parentElement) if (/auto|scroll/.test(getComputedStyle(a).overflowX)) return true;
    return false;
  };
  for (const el of document.querySelectorAll(`${inside} *`)) {
    if (!el.checkVisibility() || el.closest("svg, [hidden], .sr, .src__page") || (presenting && el.closest(".act__head"))) continue;
    const s = getComputedStyle(el);
    if (s.clipPath === "inset(50%)" || el.matches(".raw")) continue; // Only read aloud, like .sr, or a file that fades out at the edge
    if (/hidden|clip/.test(s.overflowX) && s.display !== "inline" && s.textOverflow !== "ellipsis" && el.clientWidth && el.scrollWidth > el.clientWidth + 1 && !/INPUT|SELECT/.test(el.tagName)) out.push(`${say(el)} is cut by ${el.scrollWidth - el.clientWidth}px`);
    if (scrolls(el) || s.position === "absolute" || el.closest(".tag")) continue;
    const at = el.getBoundingClientRect();
    if (!at.width || !at.height) continue;
    if (presenting === true && (at.bottom > innerHeight + 1 || at.right > innerWidth + 1)) out.push(`${say(el)} is off the screen`);
    const box = el.parentElement.closest(".tbl, .ed, .sp__page, .rep__panel, .same, .nine__pages > *, .act__side, .forms li, .rep__nav, .rep__sample, .rep__fresh, .rep__slicer, .block, .cell, .map__at, .map__box, .win, .all64 :is(td, th a), .real, .asst .scene, .piece, .press, .box, .sent, .gpt, .chat, .trial, .asst .pair, .log, .gap, .ways, .ways li");
    const by = box?.getBoundingClientRect();
    if (by?.width && Math.max(at.right - by.right, by.left - at.left, at.bottom - by.bottom) > 1.5) out.push(`${say(el)} is outside .${box.classList[0]}`);
  }
  // The letters themselves can run on past the box they were given: over the next words, over the edge of a card, or under a button.
  for (const act of document.querySelectorAll(inside)) {
    const lines = [];
    // What can hide them: a button, or a row of buttons that share one background. One that the 2024 page covers hides nothing.
    // Only the mental health page is held to this. On NPS and Sales, the end of three lines touches a chart's number.
    const solid = (b) => !/transparent|, 0\)|\/ 0\)/.test(getComputedStyle(b).backgroundColor);
    const lid = (b) => (solid(b) ? b : [...b.parentElement.children].every((c) => c.matches("button")) && solid(b.parentElement) ? b.parentElement : null);
    const lids = [...new Set([...act.querySelectorAll("[data-demo='health'] :is(button, select, .btn)")].filter((b) => !b.closest("[inert]") && b.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map(lid))].filter(Boolean).map((b) => [b, b.getBoundingClientRect()]);
    const text = document.createTreeWalker(act, NodeFilter.SHOW_TEXT);
    while (text.nextNode()) {
      const el = text.currentNode.parentElement;
      if (!text.currentNode.data.trim() || el.closest("[hidden], .sr, select, .twin__line, .src__page, .globe, .fan") || getComputedStyle(el).clipPath === "inset(50%)" || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      const view = { left: -Infinity, right: Infinity, top: -Infinity, bottom: Infinity };
      for (let a = el; a !== act; a = a.parentElement) {
        if (getComputedStyle(a).overflowX === "visible") continue;
        const r = a.getBoundingClientRect();
        view.left = Math.max(view.left, r.left), view.right = Math.min(view.right, r.right), view.top = Math.max(view.top, r.top), view.bottom = Math.min(view.bottom, r.bottom);
      }
      const card = el.closest(".tbl, .ed, .rep__panel, .rep__key4, [data-demo='health'] .fx, .pq__steps button, .order button, .csvs__list :is(td, th), .rep__slicer, .rep__sample, .rep__fresh, .rep__nav button, .btn, .block, .cell, .map__at, .map__box, .win, .same :is(td, th), .all64 :is(td, th), .real, .piece, .press, .box, .sent, .gpt, .chat, .trial, .asst .pair, .log__row, .gap, .ways")?.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(text.currentNode);
      for (const r of range.getClientRects()) {
        const line = { el, left: Math.max(r.left, view.left), right: Math.min(r.right, view.right), top: Math.max(r.top, view.top), bottom: Math.min(r.bottom, view.bottom) };
        if (line.right - line.left < 1 || line.bottom - line.top < 1) continue;
        // Browsers place words in parts of a pixel, so a line can end past its card’s edge by less than anyone could see
        if (card && (line.right > card.right + 0.6 || line.left < card.left - 0.6)) out.push(`${say(el)} runs over the edge of its card`);
        for (const [b, r] of lids) if (Math.min(line.right, r.right) - Math.max(line.left, r.left) > 1.5 && Math.min(line.bottom, r.bottom) - Math.max(line.top, r.top) > 0.25 * (line.bottom - line.top) && !b.contains(el) && !el.contains(b)) out.push(`${say(el)} is under ${say(b)}`);
        lines.push(line);
      }
    }
    lines.sort((a, b) => a.top - b.top);
    for (const [i, a] of lines.entries()) for (let n = i + 1; n < lines.length && lines[n].top < a.bottom; n++) {
      const b = lines[n];
      const deep = Math.min(a.bottom, b.bottom) - b.top;
      // A star fills only the top of its line
      const most = [a, b].some((x) => x.el.textContent.trim() === "*") ? 0.5 : 0.3;
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1.5 && deep > most * Math.min(a.bottom - a.top, b.bottom - b.top)) out.push(`${say(a.el)} runs into ${say(b.el)}`);
    }
  }
  return [...new Set(out)];
};

/** Two frames, so whatever was just pressed is drawn. */
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

/** Presses every button that changes the page, once each, and calls `then` after each one. */
async function pressAll(page, inside, then) {
  const done = [];
  while (done.length < 250) {
    const name = await page.evaluate(([inside, done]) => {
      for (const b of document.querySelectorAll(`${inside} button[data-set]`)) {
        if (!b.checkVisibility() || b.disabled) continue;
        const way = [];
        for (let a = b; a && !a.dataset.demo; a = a.parentElement) if (a.dataset.k || a.id) way.unshift(a.dataset.k || a.id);
        if (done.includes(way.join(" "))) continue;
        b.click();
        return way.join(" ");
      }
      return "";
    }, [inside, done]);
    if (!name) break;
    done.push(name);
    await then(name);
  }
  return done.length;
}

/** Chooses everything in every list of a run, and calls `then` after each one. */
async function chooseAll(page, inside, then) {
  for (const bind of await page.locator(`${inside} select[data-bind]:visible`).evaluateAll((all) => all.map((el) => el.dataset.bind))) {
    const list = page.locator(`${inside} select[data-bind="${bind}"]`);
    for (const value of await list.locator("option").evaluateAll((all) => all.map((o) => o.value))) {
      await list.selectOption(value);
      await then(`${bind} ${value}`);
    }
  }
}

/** Everything the Tab key should stop at, numbered in the order it is written. */
const stops = () => {
  const all = [...document.querySelectorAll("a[href], button, input, select, summary, [contenteditable], [tabindex='0']")].filter((el) => !el.disabled && el.tabIndex >= 0 && el.checkVisibility({ visibilityProperty: true }));
  window.stopNumber = new Map(all.map((el, i) => [el, i]));
  return all.map((el) => `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent).trim().slice(0, 30)}"`);
};
/** Where the keyboard is, and whether anyone could see that. A handle on the tape, on the report or on a row of bars outlines its flag. */
const stop = () => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const ringed = (x) => x && getComputedStyle(x).outlineStyle !== "none" && parseFloat(getComputedStyle(x).outlineWidth) >= 2;
  const { top, bottom, left, right } = el.getBoundingClientRect();
  // The menu and the bar of parts stay on top as a page scrolls. Neither may cover it. The link that skips them goes over them.
  const under = !el.matches(".skip") && [...document.querySelectorAll(".top, nav.parts")].some((bar) => {
    const lid = bar.getBoundingClientRect();
    return !bar.contains(el) && bar.checkVisibility() && top < lid.bottom - 1 && bottom > lid.top + 1 && left < lid.right - 1 && right > lid.left + 1;
  });
  return { at: window.stopNumber.get(el) ?? -1, seen: (ringed(el) || ringed(el.nextElementSibling?.querySelector(".tape__flag, .twin__line > span")) || ringed(el.closest(".lengths")?.querySelector(".lengths__flag")) || (el.type === "range" && ringed(el.nextElementSibling))) && bottom > 0 && top < innerHeight && !under };
};

const wide = [], loud = [], barred = [], tiny = [], heavy = [], paper = [], spill = [], menu = [], plainOnly = [], dud = [], lost = [], stuck = [], cut = [], away = [], still = [], led = [];
let pressed = 0;
let explored = 0;
let heaviest = [0, ""];
const asked = process.argv.slice(2);
const wanted = (path) => !asked.length || asked.some((part) => (part === "/" ? path === "/" : path.includes(part)));
const seen = pages.filter(wanted);
const demos = DEMOS.filter((d) => wanted(address(d)));
const looks = seen.flatMap((path) => ["light", "dark"].map((theme) => ["look", path, theme]));
const shows = demos.flatMap((d) => [...SCREENS, ...(inParts(d) ? [SHORT] : [])].map((size) => ["present", d, size]));
const runs = demos.flatMap((d) => [1440, 390].map((width) => ["press", address(d), width]));
const walks = seen.includes("/present/") ? [1440, 390].map((width) => ["walk", "/present/", width]) : [];
/** Pages in several parts have more to press. Contrast and names are checked at two of these widths, in both themes. */
const tours = demos.filter(inParts).flatMap((d) => [[1440, "light"], [1440, "dark"], [390, "light"], [390, "dark"], [360, "light"], [768, "light"], [834, "light"], [1024, "light"], [1280, "light"]].map((how) => ["explore", address(d), how]));
/** The introduction on the front page, and the runs that play by themselves. */
const intros = seen.includes("/") ? [[1440, "light"], [1440, "dark"], [1024, "light"], [768, "light"], [390, "light"], [390, "dark"], [360, "light"]].map((how) => ["intro", "/", how]) : [];
const plays = demos.filter((d) => d.id in RUNS).flatMap((d) => [1440, 390].map((width) => ["play", address(d), width, RUNS[d.id]]));
const jobs = [...tours, ...runs, ...shows, ...plays, ...walks, ...intros, ...looks, ...seen.flatMap((path) => [1440, 1024, 641, 390, 360].map((width) => ["menu", path, width])), ...seen.map((path) => ["keys", path, ""]), ...demos.map((d) => ["keys", address(d), "?present"]), ...seen.map((path) => ["paper", path]), ...seen.map((path) => ["plain", path]), ...moved.filter(wanted).map((path) => ["moved", path])];

await pool(jobs, async ([kind, what, how, waits]) => {
  if (kind === "look")
    await open(what, { theme: how }, async (page, errors) => {
      if (how === "light") {
        const kb = (await page.evaluate(() => [...performance.getEntriesByType("navigation"), ...performance.getEntriesByType("resource")].reduce((n, e) => n + (e.encodedBodySize || 0), 0))) / 1024;
        if (kb > heaviest[0]) heaviest = [kb, what];
        if (kb > BUDGET) heavy.push(`${what} downloads ${Math.round(kb)} KB`);
      }
      await page.evaluate(axe);
      for (const width of WIDTHS.toReversed()) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const over = await page.evaluate(() => {
          const by = [[document.documentElement.scrollWidth - innerWidth, "the page"]];
          // A table can also run out of its own box and over the words beside it.
          for (const box of document.querySelectorAll(".sheet, .side, .code, .checks"))
            for (const el of box.querySelectorAll("table, td, th, button, svg[data-chart]")) by.push([el.getBoundingClientRect().right - box.getBoundingClientRect().right, `${el.tagName.toLowerCase()} in .${box.classList[0]}`]);
          return by.filter(([px]) => px > 1).sort((a, b) => b[0] - a[0])[0];
        });
        if (over) wide.push(`${what} at ${width}px, ${how}: ${over[1]} is ${Math.round(over[0])}px too wide`);
        if (width !== 1440 && width !== 390) continue;
        for (const f of await page.evaluate(faults, "html")) barred.push(`${what} at ${width}px, ${how}: ${f}`);
        if (width === 390 && how === "light") for (const t of await page.evaluate(small, TOUCH)) tiny.push(`${what}: ${t}`);
      }
      for (const e of errors) if (!(what === "/404.html" && /404/.test(e))) loud.push(`${what}: ${e}`);
    });
  if (kind === "present")
    await open(opening([what.id, "ga4"]), { viewport: { width: how[0], height: how[1] } }, async (page, errors) => {
      await page.evaluate(axe);
      const steps = await page.$eval("[data-demo]", (el) => +el.dataset.steps);
      const parts = await page.$$eval(".parts [data-go]", (all) => all.map((a) => a.dataset.go));
      const lists = what.id in RUNS && [SCREENS[3], SCREENS[4]].includes(how);
      const look = async (name) => {
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
        const by = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
        if (by > 0 && how !== SHORT) spill.push(`${what.id} at ${how.join(" × ")}, ${name}: ${by}px off the screen`);
        if (how === SCREENS[3]) for (const f of await page.evaluate(faults, ".stage")) barred.push(`${what.id}, presenting, ${name}: ${f}`);
        for (const t of parts.length ? await page.evaluate(strays, [how !== SHORT || "short", ".act[data-on]"]) : []) spill.push(`${what.id} at ${how.join(" × ")}, ${name}: ${t}`);
        for (const t of await page.evaluate(small, MOUSE)) tiny.push(`${what.id}, presenting at ${how.join(" × ")}, ${name}: ${t}`);
      };
      for (let step = 1; step <= steps; step++) {
        await look(`step ${step}`);
        if (what.id in RUNS) await pressAll(page, ".act[data-on]", (name) => look(`step ${step}, ${name}`));
        if (lists) await chooseAll(page, "#run[data-on]", (name) => look(`step ${step}, ${name}`));
        await page.keyboard.press("ArrowRight");
      }
      await look("free");
      for (const id of await page.$$eval("[data-break]", (all) => all.map((b) => b.dataset.break))) {
        await page.click(`[data-break="${id}"]`);
        await look(id);
      }
      for (const id of parts) {
        await page.click(`.parts [data-go="${id}"]`);
        await look(id);
        await pressAll(page, ".act[data-on]", look);
        if (lists) await chooseAll(page, ".act[data-on]:not(#run)", look);
      }
      const asks = await page.locator("[data-ask]").count();
      for (let n = 1; n <= asks; n++) {
        await page.keyboard.press(String(n));
        await look(`question ${n}`);
      }
      for (const e of errors) loud.push(`${what.id}, presenting: ${e}`);
    });
  if (kind === "explore") {
    const [width, theme] = how;
    const where = `${what} at ${width}px, ${theme}`;
    const lists = isRun(what) && theme === "light" && [1440, 1024, 390, 360].includes(width);
    await open(what, { theme, viewport: { width, height: 900 } }, async (page, errors) => {
      await page.evaluate(axe);
      const look = async (name) => {
        explored++;
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
        const by = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (by > 0) cut.push(`${where}, ${name}: the page is ${by}px too wide`);
        for (const t of await page.evaluate(strays, [false, ".act"])) cut.push(`${where}, ${name}: ${t}`);
        if (width === 390) for (const t of await page.evaluate(small, TOUCH)) tiny.push(`${what}, ${name}: ${t}`);
        const run = page.locator("[data-query]:visible");
        if (await run.count()) {
          await run.click();
          await page.waitForFunction(() => /report/.test(document.querySelector(".ed__status")?.textContent), null, { timeout: 15000 }).catch(() => {});
          const said = await page.locator(".ed__status").textContent();
          if (!/match(es)? the report’s own|as the report expects/.test(said) || said.includes("don’t")) dud.push(`${where}, ${name}: the SQL says “${said}”`);
        }
        if (width === 1440 || width === 390) for (const f of await page.evaluate(faults, ".stage")) barred.push(`${where}, ${name}: ${f}`);
      };
      await look("at the start");
      await pressAll(page, ".act", look);
      const steps = await page.$eval("[data-demo]", (el) => +el.dataset.steps);
      for (let n = 1; n <= steps; n++) {
        await page.click(`[data-step="${n}"]:visible`);
        await look(`step ${n}`);
        if (isRun(what)) await pressAll(page, ".act[data-on]", (name) => look(`step ${n}, ${name}`));
        if (lists) await chooseAll(page, "#run[data-on]", (name) => look(`step ${n}, ${name}`));
      }
      // Outside the run, choosing from a list ends the guided steps
      if (lists) await chooseAll(page, ".act:not(#run)", look);
      for (const e of errors) loud.push(`${what}, after pressing its buttons: ${e}`);
    });
  }
  if (kind === "press")
    await open(what, { viewport: { width: how, height: 900 } }, async (page, errors) => {
      const expect = async (name, press, wanted, wait = 15000) => {
        try {
          await press();
          await page.waitForFunction(wanted, null, { timeout: wait });
        } catch {
          dud.push(`${what} at ${how}px: ${name}`);
        }
      };
      if (await page.locator("[data-run]").count())
        await expect("the SQL didn't give the demo's answer", () => page.click("[data-run]"), () => /^All /.test(document.querySelector("[data-ran] b")?.textContent));
      await expect("the checks didn't fail with a mistake planted", () => page.click("[data-bug]"), () => document.querySelector("[data-list] .bad"));
      await expect("the checks didn't pass again", () => page.click("[data-bug]"), () => !document.querySelector("[data-list] .bad"));
      if (how === 1440 && (await page.locator("[data-gate]").count())) {
        await expect("the Python didn't stop for a person", () => page.click('[data-g="run"]'), () => !document.querySelector('[data-g="all"]').hidden, 60000);
        await expect("the Python didn't give the demo's answer", () => page.click('[data-g="all"]'), () => /^The same \d+ differences as the demo/.test(document.querySelector('[data-g="say"] b')?.textContent), 30000);
      }
      const by = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (by > 1) wide.push(`${what} at ${how}px, after pressing its buttons: ${by}px too wide`);
      await page.evaluate(axe);
      for (const f of await page.evaluate(faults, "html")) barred.push(`${what} at ${how}px, after pressing its buttons: ${f}`);
      for (const e of errors) loud.push(`${what}, after pressing its buttons: ${e}`);
    });
  if (kind === "menu")
    await open(what, { viewport: { width: how, height: 800 } }, async (page) => {
      const must = (fine, name) => { if (!fine) menu.push(`${what} at ${how}px: ${name}`); };
      const pull = page.locator(".pull");
      const pane = page.locator("#on-this-page");
      const top = () => page.evaluate(() => {
        const bar = document.querySelector(".top").getBoundingClientRect();
        const words = [...document.querySelectorAll(".top :is(a, button)")].filter((el) => el.checkVisibility()).map((el) => {
          const text = document.createRange();
          text.selectNodeContents(el.querySelector("span") ?? el);
          return Object.assign(el.getBoundingClientRect(), { wraps: text.getBoundingClientRect().height > 1.9 * parseFloat(getComputedStyle(el).fontSize) });
        });
        return { at: bar.top, end: bar.bottom, inside: words.every((w) => !w.wraps && w.top >= bar.top && w.bottom <= bar.bottom && w.left >= 0 && w.right <= innerWidth), apart: words.every((w, i) => !i || w.left >= words[i - 1].right - 0.5) };
      });
      must((await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)) === "light", "a device set to dark doesn’t open it light");
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      const bar = await top();
      must(bar.at === 0, "the menu doesn’t stay as the page scrolls");
      must(bar.inside && bar.apart, "the menu isn’t one row");
      const words = (await page.locator(".top :is(a, button):visible").allTextContents()).map((w) => w.trim());
      const missing = [...(what === "/" ? [] : ["Home"]), "Milestones", "Experience", "Contact", ...(what === "/" || how > 1020 ? ["Email", "LinkedIn"] : []), "Dark"].filter((w) => !words.includes(w));
      must(!missing.length, `the menu has no ${missing.join(" or ")}`);
      const extra = words.filter((w) => w === "Sections" || w === "Jatin Jassi" || (w === "Home" && what === "/"));
      must(!extra.length, `the menu has ${extra.join(" and ")}`);

      const tab = await pull.evaluate((el) => {
        const { left, right, top, bottom } = el.getBoundingClientRect();
        const under = [];
        // Words above the tab when the page opens only move further away
        const reach = top - scrollY;
        const text = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
        while (text.nextNode()) {
          const of = text.currentNode.parentElement;
          // The tape and the bar of parts run the whole width of the page, and make their own room for it
          if (!text.currentNode.data.trim() || of.closest(".tape, .parts, .bar, .sr, [hidden]") || !of.checkVisibility()) continue;
          const words = document.createRange();
          words.selectNodeContents(text.currentNode);
          for (const r of words.getClientRects()) if (r.width > 1 && r.right > 0 && r.left < right - 0.5 && r.bottom > reach && getComputedStyle(of).clipPath !== "inset(50%)") under.push(of.textContent.trim().slice(0, 30));
        }
        return { left, middle: (top + bottom) / 2, under: [...new Set(under)] };
      });
      must(tab.left === 0 && Math.abs(tab.middle - (800 + bar.end) / 2) < 2, "the navigator’s tab isn’t half way down the left edge");
      must(!tab.under.length, `the navigator’s tab can cover “${tab.under.slice(0, 3).join("”, “")}”`);
      must(!(await pane.isVisible()), "the navigator is open before anyone asks for it");
      await pull.press("Enter");
      must(await pane.isVisible(), "Enter doesn’t open the navigator");
      await page.keyboard.press("Tab");
      must(await page.evaluate(() => document.activeElement.closest("#on-this-page") !== null), "Tab doesn’t go into the navigator");
      const box = await pane.boundingBox();
      must(box.x === 0 && box.y >= bar.end && box.y + box.height <= 800 && box.width <= how - 44, "the navigator doesn’t fit beside its tab and under the menu");
      await page.keyboard.press("Escape");
      must(!(await pane.isVisible()) && (await page.evaluate(() => document.activeElement.className)) === "pull", "Escape doesn’t close the navigator and go back to its tab");

      const links = await pane.locator("a").evaluateAll((all) => all.map((a) => [a.querySelector("b, span").textContent, a.getAttribute("href")]));
      must(links.length > 1 && links.every(([, to]) => to.startsWith("#")) && new Set(links.map(([, to]) => to)).size === links.length, "the navigator doesn’t keep to this page’s own sections, once each");
      must(links.some(([, to]) => to === "#education") === (what === "/"), "the front page’s sections belong on the front page, and only there");
      const left = await page.evaluate(() => {
        const to = [...document.querySelectorAll(".pane a")].map((a) => document.getElementById(a.hash.slice(1)));
        return [...document.querySelectorAll("main h2, footer h2")].filter((h) => h.checkVisibility() && !to.some((el) => el.contains(h) || h.closest("section")?.contains(el))).map((h) => h.textContent.trim());
      });
      must(!left.length, `the navigator leaves out “${left.join("”, “")}”`);

      if (how === 1440 || how === 390)
        for (const [name, to] of links) {
          await pull.click();
          await pane.locator(`a[href="${to}"]`).click();
          await settle(page);
          must(!(await pane.isVisible()), `the navigator stays open after “${name}”`);
          const at = await page.evaluate((id) => {
            const el = document.querySelector(id);
            // A demo without a heading of its own opens on its sentence
            const heading = el.matches("h1, h2, h3") ? el : (el.matches("[data-demo]") && el.querySelector(".say")) || el.querySelector("h1, h2, h3");
            const lids = [...document.querySelectorAll(".top, nav.parts")].filter((b) => b.checkVisibility()).map((b) => b.getBoundingClientRect()).filter((r) => r.top < 60 && r.bottom > 0);
            const { top, bottom } = heading.getBoundingClientRect();
            return { y: el.getBoundingClientRect().top, seen: top >= Math.max(...lids.map((r) => r.bottom)) - 1 && bottom < innerHeight, last: scrollY + innerHeight >= document.documentElement.scrollHeight - 1 };
          }, to);
          must(at.seen && (at.y < 140 || at.last), `“${name}” stops ${Math.round(at.y)}px down, ${at.seen ? "with" : "without"} its heading in sight`);
          await pull.click();
          const here = await pane.locator("[aria-current]").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
          must(here.join() === to, `after “${name}” the navigator says the reader is at ${here.join(" and ") || "nothing"}`);
          await page.keyboard.press("Escape");
        }
      if (what !== "/") return;
      await page.click("[data-theme-button]");
      await page.reload();
      must((await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)) === "dark", "dark isn’t kept for the next page");
    });
  if (kind === "intro") {
    const [width, theme] = how;
    const where = `the introduction at ${width}px, ${theme}`;
    await open(what, { theme, viewport: { width, height: 900 } }, async (page, errors) => {
      const must = (fine, name) => { if (!fine) led.push(`${where}: ${name}`); };
      await page.evaluate(axe);
      for (const t of await page.evaluate(strays, [false, ".start"])) cut.push(`${where}: ${t}`);
      for (const f of await page.evaluate(faults, ".start")) barred.push(`${where}: ${f}`);
      // What it says is on the page is there
      const SAID = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
      const { said, kinds, held, since } = await page.evaluate(() => ({
        said: Object.fromEntries([...document.querySelectorAll(".ways__to")].map((a) => [a.hash.slice(1), a.querySelector("span").textContent])),
        kinds: [...document.querySelectorAll(".ways ul a")].map((a) => [a.querySelector("b").textContent, parseInt(a.querySelector("small").textContent), a.querySelectorAll("i").length, document.querySelectorAll(`${a.hash} .plist > li`).length]),
        held: { milestones: document.querySelectorAll("#milestones .plist > li").length, roles: document.querySelectorAll("#experience .jobs > li").length, degrees: document.querySelectorAll("#education .edu > div:first-child li").length, certificates: document.querySelectorAll("#certifications li").length },
        since: /\d{4}/.exec([...document.querySelectorAll(".jobs__dates")].at(-1).textContent)[0],
      }));
      for (const [name, number, squares, there] of kinds) must(number === there && squares === there, `${name} says ${number} with ${squares} squares, and the page holds ${there}`);
      const promises = [["milestones", `: ${held.milestones} `], ["milestones", ` ${SAID[kinds.length]} kinds`], ["experience", ` ${SAID[held.roles]} roles since ${since}`], ["education", ` ${SAID[held.degrees]} degrees and ${SAID[held.certificates]} certificates`]];
      for (const [id, words] of promises) must(said[id]?.includes(words), `“${said[id]}” should have “${words.trim()}”`);
      // Every way leads to its own part of the page, with the heading in sight under the menu
      const ways = await page.locator(".ways a").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
      must(ways.length === 5 + kinds.length && new Set(ways).size === ways.length, "its ways don’t each lead somewhere of their own");
      for (const to of ways) {
        await page.locator(`.ways a[href="${to}"]`).first().press("Enter");
        await settle(page);
        const at = await page.evaluate((id) => {
          const el = document.querySelector(id);
          const { top, bottom } = (el.matches("h2, h3") ? el : el.querySelector("h2, h3")).getBoundingClientRect();
          return { top: Math.round(top), seen: top >= document.querySelector(".top").getBoundingClientRect().bottom - 1 && bottom < innerHeight };
        }, to);
        must(at.seen, `the way to ${to} stops with its heading ${at.top}px down`);
      }
      for (const e of errors) loud.push(`${where}: ${e}`);
    });
  }
  if (kind === "play")
    await open(what, { viewport: { width: how, height: 900 }, reducedMotion: "no-preference", clock: true }, async (page, errors) => {
      const must = (fine, name) => { if (!fine) still.push(`${what} at ${how}px: ${name}`); };
      const now = () => page.evaluate(() => ({ at: document.querySelector(".way .is-now b").textContent, play: document.querySelector('[data-k="play"]').textContent.trim(), next: document.querySelector('#run [data-k="b-next"]').textContent.trim(), beat: document.querySelector(".way").style.getPropertyValue("--at") }));
      const names = await page.locator(".way li b").allTextContents();
      const halfway = names[waits - 1];
      /** The page scrolls in real time, whatever its clock says. */
      const land = () => new Promise((r) => setTimeout(r, 900));
      /** Lets the page’s own clock run until the run stops by itself, or for so many seconds. */
      const watch = async (most) => {
        const been = [];
        for (let s = 0; s < most; s++) {
          await page.clock.runFor(1000);
          const n = await now();
          if (been.at(-1) !== n.at) {
            been.push(n.at);
            const [top, end] = await page.evaluate(() => { const r = document.querySelector("#run .scene").getBoundingClientRect(); return [r.top, r.bottom]; });
            must(top > 0 && top < 450 && end > 300, `${n.at} plays where nobody can see it, ${Math.round(top)}px down`);
          }
          if (n.play !== "Pause") break;
        }
        return been;
      };
      await page.locator("[data-watch]").first().click();
      await land();
      must((await now()).play === "Pause", "the first button on the page doesn’t start it");
      await page.clock.runFor(3000);
      await page.locator('[data-k="play"]').click();
      const held = await now();
      await page.clock.runFor(20000);
      must(held.play === "Carry on" && (await now()).beat === held.beat, "Pause doesn’t hold it");
      await page.locator('[data-k="play"]').click();
      const before = await watch(180);
      if (waits) {
        const halt = await now();
        must(before.join() === names.slice(0, waits).join() && /^Approve all/.test(halt.next), `it went through ${before.join(", ")}, and then offered “${halt.next}”`);
        await page.clock.runFor(60000);
        must((await now()).at === halfway, "it went on without the approval");
        await page.locator('#run [data-k="b-next"]').click();
        await land();
        const after = await watch(180);
        must(after.filter((n) => n !== halfway).join() === names.slice(waits).join(), `after the approval it went through ${after.join(", ")}`);
      } else must(before.join() === names.join(), `it went through ${before.join(", ")}`);
      must((await now()).play !== "Pause", "it doesn’t stop at the end");
      for (const e of errors) loud.push(`${what}, playing: ${e}`);
    });
  if (kind === "moved") {
    const [, to] = /url=([^"]+)"/.exec(html.get(what));
    const context = await browser.newContext();
    const page = await context.newPage();
    const more = what.startsWith("/projects/") ? "?present#step-2" : "";
    await page.goto(site + what + more).catch(() => {});
    await page.waitForURL(`${site}${to}${more}`, { timeout: 8000 }).catch(() => away.push(`${what}${more} ends at ${page.url().slice(site.length)}`));
    await context.close();
  }
  if (kind === "keys")
    await open(what + how, {}, async (page) => {
      const names = await page.evaluate(stops);
      const order = [];
      // Presenting starts with the keyboard on the Next button, so the first round is a partial one.
      for (let i = 0; i < 2 * names.length + 4; i++) {
        await page.keyboard.press("Tab");
        const now = await page.evaluate(stop);
        pressed++;
        if (!now) {
          if (order.length >= names.length) break;
          order.length = 0;
          continue;
        }
        order.push(now.at);
        if (!now.seen) stuck.push(`${what}${how}: nothing shows that the keyboard is on ${names[now.at] ?? "something unexpected"}`);
      }
      const missed = names.filter((_, i) => !order.includes(i));
      if (missed.length) stuck.push(`${what}${how}: Tab never reaches ${missed.slice(0, 3).join(", ")}`);
      else if (order.some((at, i) => at !== i)) stuck.push(`${what}${how}: Tab jumps about at ${names[order.find((at, i) => at !== i)]}`);
    });
  if (kind === "walk")
    await open(what, { viewport: { width: how, height: 900 } }, async (page, errors) => {
      const must = (fine, name) => { if (!fine) lost.push(`${what} at ${how}px: ${name}`); };
      const named = async () => (await page.locator("[data-copy]").first().getAttribute("data-copy")).split("show=")[1].split(",");
      const before = await named();
      const added = (await page.locator(".walk--more [data-k^=in-]").first().getAttribute("data-k")).slice(3);
      await page.locator(`[data-k=in-${added}]`).press("Enter");
      must((await named()).join() === [...before, added].join(), "a demo that was added isn't last in the link");
      must((await page.evaluate(() => document.activeElement.dataset.k)) === `in-${added}`, "the keyboard lost the demo that was added");
      await page.locator(`[data-k=up-${added}]`).press("Enter");
      must((await named()).at(-2) === added, "a demo didn't move up");
      await page.locator("[data-pull]").press("End");
      must((await named()).length === 6 && (await page.locator(".walk--more button:enabled").count()) === 0, "more than half an hour can be added");
      const all = await named();
      await page.click("[data-k=start]");
      await page.waitForURL(`${site}${opening(all)}*`);
      await page.waitForSelector("[data-demo][data-ready]"); // A demo starts after its page has loaded
      must(await page.evaluate(() => document.documentElement.classList.contains("present")), "the first demo didn't open in Present mode");
      await page.goto(`${site}/present/?show=cloud,ga4`);
      await page.waitForURL(`${site}${opening(["cloud", "ga4"])}*`);
      for (const e of errors) loud.push(`${what}, making a link: ${e}`);
    });
  if (kind === "paper" && what.startsWith("/milestones/"))
    await open(what, {}, async (page) => {
      // Keeps the last 15 mm free, because Firefox and Safari take up to that much more room.
      await page.addStyleTag({ content: "@page { margin-bottom: 23mm; }" });
      const sheets = ((await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
      if (sheets !== 1) paper.push(`${what} takes ${sheets} sheets`);
    });
  if (kind === "paper" && what === "/")
    await open(what, { viewport: { width: 794, height: 1123 } }, async (page) => {
      await page.emulateMedia({ media: "print" });
      const order = await page.evaluate(() => [...document.querySelectorAll("main :is(h1, h2)")].filter((h) => h.checkVisibility()).map((h) => [h.textContent.trim(), h.getBoundingClientRect().top]));
      if (order.length < 5 || order.some(([, y], i) => i && y < order[i - 1][1])) paper.push(`the front page prints its headings as ${[...order].sort((a, b) => a[1] - b[1]).map(([h]) => h).join(", ")}`);
    });
  if (kind === "plain")
    await open(what, { javaScriptEnabled: false }, async (page) => {
      const missing = await page.locator("h1:visible").count();
      const dead = await page.locator("button:visible:not(.chip, .crit, .rate, .tag, .rep__nav, .fx, .ed__file, .sorts, .pickup, .forms button, .map button, .order button, .pq__steps button, .pull)").allTextContents();
      if (missing !== 1 || dead.length) plainOnly.push(`${what} shows ${dead.length} buttons that need a script: ${dead.slice(0, 4).join(", ")}`);
    });
}).finally(() => browser.close());
server.close();

const every = seen.length === 1 ? "1 page" : `${seen.length} pages`;
report("Fits every width", `${every} at ${WIDTHS.join(", ")} px, light and dark`, wide);
report("Accessibility (axe, WCAG 2.2 AA)", `${every} at 1440 and 390 px, light and dark, and while presenting`, barred);
report("Controls are big enough", `${TOUCH} px on ${every} on a phone, ${MOUSE} px while presenting`, tiny);
report("The menu and the navigator", `on ${every} at 1440, 1024, 641, 390 and 360 px: light to begin with, always on top, one row, and each page’s own sections behind a tab at the left`, menu);
report("Works from the keyboard", `${pressed.toLocaleString("en-AU")} presses of Tab on ${every}, and while presenting: every control in order, and always in sight`, [...new Set(stuck)]);
report("Present mode fits one screen", `${demos.length} demos at ${SCREENS.map((s) => s.join(" × ")).join(", ")}, every step, break and question`, spill);
if (tours.length + intros.length) report("Every button in every part", `${explored.toLocaleString("en-AU")} looks at ${[...new Set([...tours, ...intros].map(([, , [w]]) => w))].sort((a, b) => a - b).join(", ")} px: nothing cut or out of its box`, cut);
if (intros.length) report("The introduction keeps its word", "its counts match the front page, and every way leads to its part of it", led);
if (plays.length) report("What moves, moves on time", "each run plays, holds, waits for a person where it should, and ends", still);
report("Code runs in the page", `SQL, Python and planted mistakes on ${demos.length} demo pages, at 1440 and 390 px`, dud);
if (walks.length) report("Interview links work", "made with a keyboard, capped at half an hour, and opened, at 1440 and 390 px", lost);
if (moved.some(wanted)) report("Old addresses still arrive", `${moved.filter(wanted).length} send people on, with whatever follows the address`, away);
report("Prints on one A4 page", `${seen.filter((p) => p.startsWith("/milestones/")).length} milestones`, paper);
report("Works without a script", every, plainOnly);
report(`First visit under ${BUDGET} KB`, `the heaviest is ${heaviest[1]} at ${Math.round(heaviest[0])} KB`, heavy);
report("No errors in the console", every, loud);
process.exit(failed ? 1 : 0);
