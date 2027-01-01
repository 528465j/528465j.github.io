import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { SIZES, shown } from "./lib/trial.ts";
import { KINDS, WALK } from "../config/site.ts";
import { DEMOS, demoFor } from "./registry.ts";
import { MOST, opening, shortLink, showing, walk, type WalkState } from "./walk.ts";

test("every demo has a test file of its own", () => {
  for (const { id } of DEMOS) assert.ok(existsSync(new URL(`${id}/${id}.test.ts`, import.meta.url)), id);
});

test("every milestone has a demo, as the home page says", () => {
  const folder = new URL("../content/milestones/", import.meta.url);
  const pages = readdirSync(folder).filter((f) => f.endsWith(".md"));
  assert.equal(pages.length, DEMOS.length);
  for (const f of pages) assert.equal(demoFor(/^demo: (\w+)$/m.exec(readFileSync(new URL(f, folder), "utf8"))?.[1] ?? "")?.slug, f.slice(0, -3));
});

test("an interview link keeps the order it was given, and drops what it doesn't know", () => {
  assert.deepEqual(showing("cloud,ga4,nothing,cloud"), ["cloud", "ga4"]);
  assert.deepEqual(showing(null), []);
  assert.equal(opening(["cloud", "ga4"]), "/milestones/cloud-platform-evaluation/?present&show=cloud,ga4");
  assert.equal(opening(["cloud", "ga4"], 1), "/milestones/ga4-power-bi-pipeline/?present&show=cloud,ga4");
  assert.equal(opening(["cloud", "ga4"], 2), "");
  assert.equal(shortLink(["ga4"]), "/present/?show=ga4");
});

test("a walkthrough holds one to six demos, and starts with one from each kind of work", () => {
  const start = walk.initial as WalkState;
  for (const size of SIZES)
    for (let n = 1; n <= MOST; n++) {
      const html = shown(walk.view({ ...start, n }, size));
      assert.doesNotMatch(html, /undefined|NaN/);
      assert.equal(html.includes("Add:") && !/data-set="[^"]*"[^>]*>Add</.test(html), n === MOST, "nothing can be added to a full half hour");
    }
  assert.deepEqual([0, 5, 17, 30].map((minutes) => walk.pull(start, "time", minutes)), [{ n: 1 }, { n: 1 }, { n: 3 }, { n: 6 }]);
  assert.equal(WALK.length, MOST);
  assert.deepEqual(showing(WALK.join()), WALK, "every one of them is a demo");
  const kind = (id: string): string => /^kind: (\w+)/m.exec(readFileSync(new URL(`../content/milestones/${demoFor(id)!.slug}.md`, import.meta.url), "utf8"))![1];
  assert.deepEqual(WALK.slice(0, KINDS.length).map(kind).sort(), KINDS.map((k) => k.id).sort());
});
