// Fast checks on the demos themselves: node --test, no build and no browser.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMOS } from "./registry.ts";
import { opening, shortLink, showing, walk } from "./walk.ts";
import type { CheckSet } from "./lib/checks.ts";
import { tapeHtml } from "./lib/tape.ts";
import type { BaseState, Demo, Size, View } from "./lib/types.ts";
import * as cloud from "./cloud/model.ts";
import * as ga4 from "./ga4/model.ts";
import * as health from "./health/model.ts";
import * as published from "./health/published.ts";
import * as melanoma from "./melanoma/model.ts";
import * as nps from "./nps/model.ts";
import * as pricing from "./pricing/model.ts";
import * as sales from "./sales/model.ts";
import * as segments from "./segments/model.ts";
import { random } from "./lib/random.ts";
import { facts as sqlFacts } from "./sql/demo.ts";
import * as sql from "./sql/model.ts";
import * as vergence from "./vergence/model.ts";

const SIZES: Size[] = [
  { w: 820, h: 430, text: 14.5, track: 1396, present: false },
  { w: 330, h: 360, text: 13, track: 358, present: false },
  { w: 900, h: 300, text: 18.5, track: 1396, present: true },
];
const words = (html: string | undefined): string => (html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const shown = (v: View): string => [v.say, v.work, v.sheet, v.key, v.title, ...v.text, v.opts, v.table, tapeHtml(v.tape)].join("\n");

/** Every state a visitor can press their way into, and every place the tape can be pulled from each of them. */
function* states(demo: Demo): Generator<[string, BaseState & Record<string, unknown>]> {
  const from: [string, object][] = [
    ["start", {}],
    ...demo.steps.map((s, i): [string, object] => [`step ${i + 1}`, { ...s.set, step: i + 1 }]),
    ...demo.breaks.map((b): [string, object] => [b.label, b.set]),
    ...demo.questions.map((q, i): [string, object] => [q.q, { ...q.set, ask: i + 1 }]),
  ];
  for (const [name, set] of from) {
    const state = { ...demo.initial, ...set };
    yield [name, state];
    if (state.step) continue;
    for (const h of demo.view(state, SIZES[0]).tape.handles)
      for (let v = h.min; v <= h.max; v += h.step ?? 1) yield [`${name}, ${h.key} at ${v}`, { ...state, ...demo.pull(state, h.key, v) }];
  }
}

for (const { id } of DEMOS) {
  const { demo }: { demo: Demo } = await import(`./${id}/demo.ts`);
  const { checks }: { checks: CheckSet } = await import(`./${id}/checks.ts`);

  test(`${id}: every check on the page passes, and the planted bug is caught`, () => {
    for (const c of checks.run(false)) assert.equal(c.bad, 0, `${c.name}: ${c.first}`);
    assert.ok(checks.run(true).some((c) => c.bad), "the bug went unnoticed");
  });

  test(`${id}: no state shows a broken number, word or tape`, () => {
    let n = 0;
    for (const [name, state] of states(demo))
      for (const size of SIZES) {
        const v = demo.view(state, size);
        const step = state.step ? demo.steps[state.step - 1].text(state) : "";
        assert.doesNotMatch(shown(v) + step, /undefined|NaN|Infinity|\[object|[\u2013\u2014]/, `${name} at ${size.track}px`);
        assert.ok(words(v.say).length > 10, `${name}: no sentence`);
        for (const h of v.tape.handles) assert.ok(h.at >= 0 && h.at <= 1, `${name}: ${h.key} is off the tape`);
        n++;
      }
    assert.ok(n > 60, `only ${n} states were tried`);
  });

  test(`${id}: Present mode has five steps, four questions and a name for its data`, () => {
    assert.equal(demo.steps.length, 5);
    assert.equal(demo.questions.length, 4);
    assert.ok(demo.data.length > 20);
  });
}

// Figures written out in sentences, each worked out again from the data.

test("ga4: the figures in the questions", () => {
  const all = ga4.rate(0, 91);
  const week = ga4.rate(68, 74);
  assert.deepEqual([Math.round(all.floor), week.floor], [46, 10]);
  assert.ok(all.pages.some((p) => p.s === 6 && p.er === 1), "a page with six sessions at 100%");
  assert.ok(all.pages.some((p) => p.s === 5) && all.pages.some((p) => p.s > 2000), "five sessions against thousands");
});

test("nps: the figures in the questions", () => {
  const june = nps.TEAM.map((_, who) => nps.tally(nps.NOW, who));
  const simple = june.reduce((a, t) => a + nps.nps(t)!, 0) / june.length;
  const store = nps.nps(nps.tally(nps.NOW))!;
  assert.deepEqual([simple.toFixed(1), nps.stars(simple)], ["55.5", 4]);
  assert.deepEqual([store.toFixed(1), nps.stars(store)], ["49.4", 3]);
  assert.deepEqual([Math.min(...june.map((t) => t.n)), Math.max(...june.map((t) => t.n))], [4, 27]);
  assert.equal(nps.needed(june[2], 55), 10);
  assert.equal(55 - Math.round(nps.nps(june[2])!), 17);
  assert.ok(200 / (nps.MINIMUM - 1) > 20 && 200 / nps.MINIMUM === 20, "one answer, just under the minimum and at it");
});

test("sales: the figures in the steps and questions", () => {
  const [BRIDGE, TREES, HOSES] = [1, 1, 3];
  const behind = (product: number, day: number) => sales.STORES.filter((_, store) => sales.pace(store, product, day).behind).map((name) => name as string);
  assert.ok(sales.PRODUCTS.every((_, product) => !sales.pace(BRIDGE, product, 3).behind), "every product at Bridge looks on pace on day 3");
  assert.equal(behind(TREES, 14).length, 6);
  assert.deepEqual(behind(HOSES, 14), ["Bridge"]);
  const trees = sales.pace(BRIDGE, TREES, 14);
  assert.deepEqual([Math.round((100 * trees.sold) / trees.target!), trees.need!.toFixed(1)], [39, "3.9"]);
  assert.ok(Math.abs(sales.pace(BRIDGE, HOSES, 21).rate - sales.pace(BRIDGE, HOSES, 14).rate) < 0.1, "hoses still sell at about the same rate a week later");

  const all = (day: number) => sales.UNITS.flat().reduce((sum, days) => sum + days[day], 0);
  const mean = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => all(from + i)).reduce((a, b) => a + b) / (to - from + 1);
  const on = (weekday: number) => {
    const days = Array.from({ length: sales.DAYS }, (_, i) => i + 1).filter((d) => sales.weekday(d) === weekday);
    return days.reduce((sum, d) => sum + all(d), 0) / days.length;
  };
  assert.equal(Math.round(on(6) / on(2)), 3, "a Saturday sells about three times as much as a Tuesday");
  assert.ok(mean(1, 11) > mean(1, 14) && mean(1, 9) < mean(1, 14), "too hopeful just after a weekend, too gloomy just before one");
});

test("pricing: the figures in the steps and questions", () => {
  const CLASSES = 2;
  const [, HALF, , UP_FRONT, EIGHT] = [0, 1, 2, 3, 4];
  const best = (stay: number, today = 14) => pricing.deal(CLASSES, stay, today).best;
  const saves = (offer: number, stay: number) => pricing.deal(CLASSES, stay, 14).saves[offer]!;
  assert.deepEqual([best(3), best(12), best(24)], [HALF, UP_FRONT, EIGHT]);
  assert.deepEqual([saves(HALF, 24), saves(EIGHT, 14), saves(EIGHT, 15)], [118.5, 112, 120], "$8 off passes half price in month 15");
  for (let stay = 2; stay <= 11; stay++) assert.equal(best(stay), HALF);
  assert.ok(saves(UP_FRONT, 6) + saves(UP_FRONT, 12) < 0, "half leaving after six months costs more than it saves");
  assert.notEqual(best(12, 19), UP_FRONT, "an offer that has ended is not picked");
  assert.ok(pricing.OFFERS.every((o) => o.ends < 93) && !pricing.planFor(4));
});

test("sql: the figures in the steps and questions", () => {
  const { FIXES, PRICES, SAMPLE, TWICE } = sql;
  const after = (n: number, rows = SAMPLE.rows, fixes = FIXES) => sql.total(sql.clean(rows, fixes.slice(0, n)));
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((n) => Math.round(sql.change(after(n)))), [34, 28, 13, -3, -5, -8]);
  assert.deepEqual(sqlFacts, { copies: 35, cents: 4, refunds: 85, testers: 17, alike: 18, us: 436, nowhere: 356, misread: 416 });

  const [raw, clean] = [after(0), after(5)];
  assert.equal(Math.max(...raw.all), raw.all[5], "June looks like the best month in the raw rows");
  assert.deepEqual([clean.all[4], clean.all[5], clean.us[4], clean.us[5]], [12090, 11075, 2370, 747]);
  assert.ok(clean.all[5] - clean.us[5] > clean.all[4] - clean.us[4], "web and app grew, so the whole fall is in the US store");

  // Both of the first two faults fell in June.
  const june = (x: sql.Row) => sql.monthOf(x, true) === 6;
  const seen = new Set<number>();
  assert.ok(SAMPLE.rows.filter((x) => seen.size === seen.add(x.order).size).every(june), "every copy is in June");
  assert.ok(SAMPLE.rows.filter((x) => Math.abs(x.amount) > 79).every((x) => june(x) && x.amount === 400 && x.store === "app"), "every amount in cents is a $4 add-on from the app in June");
  assert.equal(Math.max(...PRICES), 79);

  assert.deepEqual(after(1, TWICE), after(1), "loading June twice changes nothing after the first fix");
  assert.deepEqual(after(5, SAMPLE.rows, [...FIXES].reverse()).all, clean.all, "the order of the fixes changes nothing at the end");
});

test("segments: the figures in the steps, questions and breaks", () => {
  const { CUSTOMERS, SETS, byChance, fitted, groups, nameOf, scale, segment, stopAt, worked } = segments;
  const share = (fits: segments.Fit[], k: number) => Math.round(100 * fits[k - 1].explained);
  const own = fitted(0, true);
  assert.deepEqual([CUSTOMERS.length, stopAt(own), share(own, 5), share(byChance(0), 5)], [2000, 5, 89, 80]);
  for (let line = 2; line <= 7; line++) assert.equal(stopAt(own, line / 100), 5, `a line at ${line} points`);
  assert.equal(new Set(groups(0, true, 5).map(nameOf)).size, 5, "five groups, five names");
  assert.equal(new Set(groups(0, true, 6).map(nameOf)).size, 5, "six groups, five names");

  // Each half of the customers, grouped on its own, then everyone placed by both.
  for (let seed = 1; seed <= 20; seed++) {
    const r = random(seed);
    const side = CUSTOMERS.map(() => r() < 0.5);
    const [a, b] = [true, false].map((which) => {
      const work = scale(CUSTOMERS.filter((_, i) => side[i] === which));
      const fits = segment(work);
      assert.equal(stopAt(fits), 5, `half ${which} of split ${seed} stops at five`);
      return CUSTOMERS.map((c) => {
        const [x, y] = [(c.age - work.middle[0]) / work.unit[0], (c.income - work.middle[1]) / work.unit[1]];
        const far = fits[4].centres.map(([p, q]) => (x - p) ** 2 + (y - q) ** 2);
        return far.indexOf(Math.min(...far));
      });
    });
    assert.ok(a.filter((g, i) => g === b[i]).length >= 0.97 * CUSTOMERS.length, `split ${seed} puts at least 97% in the same group`);
  }

  assert.equal(SETS[1].filter((c, i) => c.income === 10 * CUSTOMERS[i].income).length, 10, "ten typing mistakes");
  assert.equal(Math.min(...groups(1, true, 5).map((g) => g.n)), 9);
  assert.equal(share(fitted(0, false), 5), 95);
  assert.deepEqual([stopAt(fitted(2, true)), share(fitted(2, true), 4), share(byChance(2), 4)], [4, 75, 75]);
  assert.deepEqual([Math.round(worked(0, true).unit[0]), Math.round(worked(0, true).unit[1] / 1000)], [17, 39]);
});

test("health: the figures in the steps, questions and breaks", () => {
  const { AVERAGE, CARE, MISSED, NT, PEOPLE, SHARE, WA, answers, tooClose } = health;
  const { AIHW, BEFORE, NOW, USED } = published;
  const [VIC, SA, TAS] = [1, 4, 5];
  const [now, before] = [answers(NOW, false), answers(BEFORE, false)];
  const first = (all: health.Answer[][], q: number) => all[q].findIndex((a) => a.comes === 1);
  assert.deepEqual([PEOPLE, SHARE, CARE, MISSED].map((q) => first(now, q)), [0, VIC, NT, VIC]);
  assert.deepEqual(now.map((l) => l[NT].comes), [5, 7, 1, 7, 6], "5th, last, first, last, and joint last on average");
  assert.equal(now[AVERAGE][TAS].comes, 6, "Tasmania shares that last position");
  assert.deepEqual([now[CARE][VIC].comes, now[MISSED][VIC].comes], [7, 1], "Victoria is the mirror image");

  const clear = now[SHARE].flatMap((a, i) => (i === NT || tooClose(a, now[SHARE][NT]) ? [] : [i]));
  assert.deepEqual(clear, [VIC], "only Victoria is clearly above the Northern Territory on distress");
  assert.ok(tooClose(now[SHARE][NT], now[SHARE][WA]), "25.7% and 26.0% can't be told apart");

  assert.equal(first(before, SHARE), SA, "South Australia came first in 2018-19");
  assert.deepEqual([Math.round(NOW.share[WA]), AIHW.wa, 1000 * NOW.high[WA], NOW.blank[WA]], [26, 29, 17700, 9.4]);
  for (const y of [NOW, BEFORE]) assert.deepEqual(answers(y, true)[SHARE].map((a) => a.comes)[NT], 7);
  assert.deepEqual(answers(NOW, true)[SHARE].map((a) => a.comes), now[SHARE].map((a) => a.comes), "leaving out the blanks keeps the order");

  assert.equal(Math.min(...USED), USED[NT]);
  assert.deepEqual([...NOW.teams].sort((a, b) => a - b).slice(0, 2), [NOW.teams[TAS], NOW.teams[NT]], "second lowest after Tasmania");
});

test("melanoma: the figures in the steps, questions and breaks", () => {
  const { SETS, accuracy, auc, cheapest, precision, tally } = melanoma;
  const [sample, rarer, camera, guess] = SETS;
  const at = (list: readonly melanoma.Scored[], cut: number) => Object.values(tally(list, cut));
  assert.deepEqual([at(sample, 100), at(sample, 50), at(sample, 33), at(sample, 17)], [[0, 40, 0, 960], [24, 16, 24, 936], [35, 5, 95, 865], [39, 1, 288, 672]]);
  assert.equal(accuracy(tally(sample, 50)), accuracy(tally(sample, 100)), "halfway is as accurate as flagging nobody");
  for (let miss = 8; miss <= 48; miss++) assert.equal(cheapest(sample, miss), 33, `a miss worth ${miss} checks`);
  assert.notEqual(cheapest(sample, 7), 33);
  assert.deepEqual([cheapest(sample, 49), cheapest(sample, 50)], [17, 17]);
  assert.deepEqual([at(rarer, 33), at(camera, 33), at(guess, 33)], [[9, 1, 96, 894], [24, 16, 19, 941], [6, 34, 124, 836]]);
  assert.deepEqual([auc(sample), auc(guess)].map((x) => x.toFixed(2)), ["0.94", "0.50"]);
  assert.deepEqual([sample, rarer].map((x) => Math.round(100 * precision(tally(x, 33))!)), [27, 9]);
  assert.ok(SETS.every((list) => list.length === 1000));
});

test("cloud: the figures in the questions and on the project page", () => {
  const { totals } = cloud.score(cloud.ONCE);
  assert.deepEqual(totals, [12, 6, 9]);
  const scale = cloud.CRITERIA.findIndex((c) => c.short === "Scale");
  const count = (n: number) => cloud.score(cloud.ONCE.map((w, i) => (i === scale ? n : w)));
  assert.deepEqual([count(4).lead, count(5).lead], [[0, 2], [2]]);
  const best = (p: number) => cloud.CRITERIA.filter((c) => c.ratings[p][0] === "best").length;
  assert.equal(best(0), 5);
  assert.equal(cloud.CRITERIA.length, 7);
});

test("vergence: the figures in the steps and on the project page", () => {
  const { asis, journal, garble, both } = vergence.RUNS;
  assert.equal(asis.found.length, 9);
  assert.equal(vergence.PLANTED.length, 5);
  assert.equal(journal.found.length, 13);
  assert.equal(garble.found.length, 11);
  assert.deepEqual(both.found.map((f) => f.size), asis.found.map((f) => f.size));
});

test("an interview link keeps the order it was given, and drops what it doesn't know", () => {
  assert.deepEqual(showing("cloud,ga4,nothing,cloud"), ["cloud", "ga4"]);
  assert.deepEqual(showing(null), []);
  assert.equal(opening(["cloud", "ga4"]), "/projects/cloud-platform-evaluation/?present&show=cloud,ga4");
  assert.equal(opening(["cloud", "ga4"], 1), "/projects/ga4-power-bi-pipeline/?present&show=cloud,ga4");
  assert.equal(opening(["cloud", "ga4"], 2), "");
  assert.equal(shortLink(["ga4"]), "/present/?show=ga4");
  for (let n = 1; n <= DEMOS.length; n++) assert.doesNotMatch(shown(walk.view({ ...walk.initial, n }, SIZES[0])), /undefined|NaN/);
});
