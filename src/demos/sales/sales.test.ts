import assert from "node:assert/strict";
import { test } from "node:test";
import { tiles } from "../lib/drawing.ts";
import { daxHtml, sqlHtml } from "../lib/microsoft.ts";
import { trial } from "../lib/trial.ts";
import { CHARTS } from "./charts.ts";
import { DAYS, JUNE, MONTHS, POINTS, PRODUCTS, SOLD, STARS, STORES, TARGETS, weekday } from "./data.ts";
import { demo } from "./demo.ts";
import { forms, sendTo } from "./flow.ts";
import { JOINS, MEASURES, NAMES, TABLES, down, written, type MeasureName } from "./measures.ts";
import { cohort, monthsOf, pointsOf, read, readAll, required, span, starsOf } from "./model.ts";
import { QUERIES } from "./query.ts";
import { expected } from "./run.ts";
import { reads } from "./semantic.ts";
import { FABRIC, HUDDLE, arrived, saleOf } from "./sent.ts";
import { called } from "./steps.ts";
import { valueOf } from "./values.ts";
import { DAY, STORE, TRIO, points, reading, sold, tallies, times } from "./why.ts";

await trial("sales");

const QUARTER = span(monthsOf(2, -1), DAY);
const [SATELLITE, MOBILE, TABLETS] = TRIO;
const text = (html: string): string => html.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const at = (set: object) => ({ ...demo.initial, ...set });

test("sales: the made-up stores tell the story the page tells", () => {
  assert.deepEqual([STORES[STORE], ...TRIO.map((p) => PRODUCTS[p])], ["Corner", "Satellite plans", "Mobile plans", "Tablets"]);
  assert.deepEqual([demo.initial.store, demo.initial.day, demo.initial.to], [STORE, DAY, MOBILE]);
  // These three are the only ones behind, and Satellite plans are the furthest
  const behind = readAll(STORE, QUARTER).filter((r) => !r.reached).sort((a, b) => a.reach - b.reach);
  assert.deepEqual(behind.map((r) => r.product), [...TRIO]);
  // One is out of reach, one takes about twice its rate, and one gets there alone
  assert.ok(times(SATELLITE) > 9 && times(MOBILE) > 1.8 && times(MOBILE) < 2.2 && times(TABLETS) < 1);
  assert.ok(reading(SATELLITE).pace < 0.7 && reading(MOBILE).pace > 0.9 && reading(MOBILE).pace < 1 && reading(TABLETS).pace > 1);
  // Everyone is behind on Satellite plans. Stores like Corner reach their target for Mobile plans.
  assert.ok(Math.abs(reading(SATELLITE).cohort - reading(SATELLITE).reach) < 0.02 && reading(MOBILE).cohort >= 1);
  // Mobile plans have sold more every month since January, and Satellite plans still sell one of two numbers
  assert.ok(sold(MOBILE).length === JUNE && sold(MOBILE).every((n, i, all) => !i || n > all[i - 1]));
  assert.equal(Math.max(...sold(SATELLITE)) - Math.min(...sold(SATELLITE)), 1);
  // Only Mobile plans bring another star
  assert.deepEqual([undefined, SATELLITE, MOBILE].map((p) => starsOf(points(p))), [3, 3, 4]);
  assert.equal(POINTS[MOBILE], 2 * POINTS[SATELLITE]);
  assert.equal(starsOf(pointsOf(readAll(STORE, QUARTER))), 3);
  const n = tallies(at({}));
  assert.equal(n.met + n.close + n.short, STORES.length * PRODUCTS.length);
});

test("sales: what the questions say about June is true", () => {
  assert.deepEqual([called(3), called(7)], [35, 57]);
  assert.ok(![1, 2, 3].some((d) => [0, 6].includes(weekday(JUNE, d))), "June has to start on weekdays");
  const average = (day: number): number => {
    const days = Array.from({ length: DAYS[JUNE] }, (_, i) => i + 1).filter((d) => weekday(JUNE, d) === day);
    return days.reduce((n, d) => n + SOLD.flat().reduce((m, months) => m + months[JUNE][d] - months[JUNE][d - 1], 0), 0) / days.length;
  };
  assert.ok(Math.abs(average(6) / average(2) - 2) < 0.2, "a Saturday sells about twice as much as a Tuesday");
  // The rate Mobile plans need went up in a week, because too few were sold in it
  const need = (day: number): number => read(STORE, MOBILE, span(monthsOf(2, -1), day)).need!;
  assert.ok(need(DAY) > need(DAY - 7) + 0.5);
  assert.equal(required(180, 169, 0), 11);
});

test("sales: stars and points follow the targets that are reached", () => {
  assert.equal(starsOf(0), 0);
  for (const [n, cut] of STARS) assert.deepEqual([starsOf(cut), starsOf(cut - 1)], [n, n - 1]);
  assert.equal(starsOf(POINTS.reduce((a, b) => a + b)), 5);
  for (const store of STORES.keys()) {
    assert.equal(cohort(store).length, STORES.length / 2);
    assert.ok(cohort(store).includes(store));
  }
});

test("sales: the model’s picture matches its DAX", () => {
  const columns = new Set(TABLES.flatMap((t) => t.columns.map((c) => `${t.name}[${c.name}]`)));
  for (const j of JOINS) assert.ok(columns.has(j.one) && columns.has(j.many), `${j.one} to ${j.many}`);
  for (const [name, m] of Object.entries(MEASURES)) {
    const named = new Set([...m.dax.matchAll(/(?:'([^']+)'|\b([A-Z]\w*))\[([^\]]+)\]/g)].map((x) => `${x[1] ?? x[2]}[${x[3]}]`));
    const called = new Set([...m.dax.matchAll(/(?<![\w'])\[([^\]]+)\]/g)].map((x) => x[1]));
    for (const c of named) assert.ok(columns.has(c), `${name} names ${c}, which isn’t in the model`);
    assert.deepEqual([...called].sort(), [...m.uses].sort(), `${name} calls`);
    // Counting rows and clearing a table name no column, so the picture may add the table’s own.
    for (const c of named) assert.ok(m.columns.includes(c), `the picture leaves out ${c} for ${name}`);
    for (const c of m.columns) assert.ok(columns.has(c), `the picture shows ${c} for ${name}`);
  }
  for (const c of CHARTS) {
    for (const m of [c.measure, ...c.also]) assert.ok(MEASURES[m], `chart ${c.n} uses ${m}`);
    for (const by of c.by) assert.ok(columns.has(by), `chart ${c.n} is split by ${by}`);
    const { tables } = reads(at({ chart: c.n }));
    for (const t of ["Sales", "Targets", "Calendar", "Stores", "Products"]) assert.ok(tables.has(t), `chart ${c.n} reads ${t}`);
    assert.equal(tables.has("Star ratings"), c.n === 8);
  }
  const used = new Set(CHARTS.flatMap((c) => down([c.measure, ...c.also])));
  assert.deepEqual(NAMES.filter((n) => !used.has(n)), [], "every measure ends up in a chart");
});

test("sales: the code fits its window, and colouring it changes no character", () => {
  for (const name of NAMES) {
    for (const line of written(name).split("\n")) assert.ok(line.length <= 52, `${name}: ${line.length} characters`);
    assert.equal(text(daxHtml(written(name))), written(name));
    // Microsoft leaves only signs and commas black, so a word without a colour is one that the rules don’t know
    assert.match(text(daxHtml(written(name)).replace(/<span class="\w+">[^<]*<\/span>/g, "")).replace(name, ""), /^[-\s=+*,<>]*$/, name);
  }
  for (const q of Object.values(QUERIES)) {
    for (const line of q.sql.split("\n")) assert.ok(line.length <= 52, `${q.name}: ${line.length} characters`);
    assert.equal(text(sqlHtml(q.sql)), q.sql);
  }
});

test("sales: the results beside the DAX agree with the charts", () => {
  const sale = saleOf(at({ units: 3 }));
  for (const extra of [undefined, sale])
    for (const store of STORES.keys())
      for (const day of [1, 17, DAY, 30])
        for (const months of [[JUNE], monthsOf(2, -1), [...MONTHS.keys()]]) {
          const time = span(months, day);
          for (const r of readAll(store, time, extra)) {
            const of = (name: MeasureName): number | null => valueOf(name, store, r.product, time, extra);
            assert.deepEqual([of("Actual"), of("Target"), of("Target Achievement (%)"), of("Cohort (%)")], [r.sold, r.target, r.reach, r.cohort]);
            assert.deepEqual([of("Current Run Rate"), of("Required Run Rate"), of("Projection"), of("PACE (%)")], [r.rate, r.need, r.projection, r.pace]);
            assert.equal(of("Points achieved"), r.reached ? POINTS[r.product] : null);
          }
          const earned = pointsOf(readAll(store, time, extra));
          assert.deepEqual([valueOf("Points achieved", store, undefined, time, extra), valueOf("Star rating", store, undefined, time, extra)], [earned || null, starsOf(earned) || null]);
        }
});

test("sales: an order that shouldn’t count stops at Fabric, and a good one reaches every chart", () => {
  for (const fault of ["cancelled", "other"] as const) {
    const s = at({ fault });
    assert.equal(sendTo(s, HUDDLE).stop, FABRIC);
    assert.equal(arrived(at({ fault, stop: HUDDLE })), undefined);
    assert.equal(forms(s)[0][0], "Left out");
    assert.equal(expected("out", s).length, expected("out", at({})).length + 1);
  }
  for (const fault of ["", "twice"] as const) {
    const s = at({ fault, stop: sendTo(at({ fault }), HUDDLE).stop });
    assert.deepEqual(arrived(s), { store: STORE, product: MOBILE, units: 2 });
    assert.equal(read(STORE, MOBILE, QUARTER, arrived(s)).sold - read(STORE, MOBILE, QUARTER).sold, 2);
  }
  // Loaded twice, the older copy is left out and the units stay as they were
  assert.deepEqual(expected("daily", at({ fault: "twice" })), expected("daily", at({})));
});

test("sales: the blocks fill their chart, and each is as big as its number", () => {
  const values = [3.83, 1.67, 0.83, 0.4, 0.2];
  const blocks = tiles(values, 663, 365);
  const all = values.reduce((a, b) => a + b);
  blocks.forEach(([x, y, w, h], i) => {
    assert.ok(Math.abs(w * h - (663 * 365 * values[i]) / all) < 1e-6);
    assert.ok(x > -1e-9 && y > -1e-9 && x + w < 663 + 1e-6 && y + h < 365 + 1e-6);
  });
  assert.equal(TARGETS.flat(2).length, 384);
});
