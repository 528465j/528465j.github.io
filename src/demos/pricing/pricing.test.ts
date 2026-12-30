import assert from "node:assert/strict";
import { test } from "node:test";
import { daxHtml, sqlHtml } from "../lib/microsoft.ts";
import { trial } from "../lib/trial.ts";
import { COLUMNS, LOOKS, type Look } from "./columns.ts";
import { DAYS, KINDS, OFFERS, PLANS, PRODUCTS, describe, longDate } from "./data.ts";
import { demo } from "./demo.ts";
import { forms, sendTo } from "./flow.ts";
import { ENTRIES, reason } from "./list.ts";
import { JOINS, MEASURES, NAMES, TABLES, chain, written, writtenStatus } from "./measures.ts";
import { CHOICES, filtered, read } from "./model.ts";
import { QUERIES, type Query } from "./query.ts";
import { ending } from "./report.ts";
import { expected } from "./run.ts";
import { reads } from "./semantic.ts";
import { FABRIC, LATE, TALK, arrived, loadedOn, mine, offersOn, type Fault } from "./sent.ts";
import { BUSINESS, MOBILE, asks, rowsOn, talk } from "./talk.ts";
import { PRICES, priceOf } from "./values.ts";
import { CUSTOMERS, DAY, bestOf, choicesOf, coverage } from "./why.ts";

await trial("pricing");

const text = (html: string): string => html.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const at = (set: object) => ({ ...demo.initial, ...set });
const all = { who: -1, product: -1, plan: -1, status: "" } as const;

test("pricing: the made-up offers tell the story the page tells", () => {
  // Like the masked page, it opens with five active offers for one product and one kind of customer
  const rows = rowsOn(at({}));
  assert.deepEqual([demo.initial.who, demo.initial.product, demo.initial.day, longDate(DAY)], [BUSINESS, MOBILE, DAY, "24 August"]);
  assert.deepEqual(rows.map((r) => r.status), Array(5).fill("Active"));
  assert.equal(new Set(rows.map((r) => r.kind)).size, KINDS.length);
  // One takes off the most each month, and another saves the most in all
  const [best, louder] = [bestOf(rows), bestOf(rows, "saves")];
  assert.deepEqual([best.what, best.total, louder.what, louder.total], ["$240 credit over 24 months", 240, "30% off for 6 months", 162]);
  assert.ok(best.days! <= 7 && ending(rows) === 2);
  // Two of the five go missing without the bridge
  assert.equal(filtered({ ...all, who: BUSINESS, product: MOBILE, status: "Active" }, DAY, { bridge: false }).length, 3);
  for (const c of CUSTOMERS) {
    const [first, second] = choicesOf(c).map((r) => r.total).sort((a, b) => b - a);
    assert.ok(first > second, `${c.asks} Two offers tie.`);
    assert.ok(new Set(choicesOf(c).map((r) => r.kind)).size >= 3, c.asks);
  }
});

test("pricing: every offer has a code of its own, and words that match its numbers", () => {
  assert.equal(new Set(ENTRIES.map((e) => e.code)).size, OFFERS.length + 2, "the list holds two offers that never reach the page, and one older copy");
  assert.equal(ENTRIES.filter((e, i) => reason(e, ENTRIES[i + 1])).length, 3);
  assert.equal(new Set(PLANS.map((p) => p.name)).size, PLANS.length);
  for (const o of OFFERS) {
    assert.ok(o.starts <= o.ends && describe(o).length <= 34, o.code);
    assert.ok(describe(o).includes(String(o.amount)) && describe(o).includes(`${o.months} months`), o.code);
  }
  assert.deepEqual([...PRODUCTS].sort((a, b) => a.localeCompare(b)), PRODUCTS);
});

test("pricing: a question changes the page, and the page answers it", () => {
  let s = at({});
  for (const [i, { q, set }] of asks(s).entries()) {
    s = { ...s, ...asks(s)[i].set, talk: i };
    const { say, note } = talk(s);
    assert.ok(say.length > 20 && note.length > 10, q);
    assert.ok(rowsOn(s).length > 1, `${q} empties the page`);
    assert.ok(COLUMNS.some((c) => c.id === (set as { look: Look }).look), q);
  }
  // Once an offer has ended, the consultant doesn’t promise it
  const [offer] = OFFERS;
  for (const day of [offer.ends, offer.ends + 1]) {
    const { say } = talk(at({ day, product: PLANS[offer.plan].product, who: -1, status: "", offer: offer.code, look: "status" }));
    assert.match(say, day > offer.ends ? /^Sorry, that one ended/ : /^Only until tonight/);
  }
});

test("pricing: the model’s picture matches its DAX", () => {
  const columns = new Set(TABLES.flatMap((t) => t.columns.map((c) => `${t.name}[${c.name}]`)));
  const inside = (dax: string) => ({
    named: new Set([...dax.matchAll(/(?:'([^']+)'|\b([A-Z]\w*))\[([^\]]+)\]/g)].map((x) => `${x[1] ?? x[2]}[${x[3]}]`)),
    called: new Set([...dax.matchAll(/(?<![\w'])\[([^\]]+)\]/g)].map((x) => x[1])),
  });
  for (const j of JOINS) assert.ok(columns.has(j.from) && columns.has(j.to), `${j.from} to ${j.to}`);
  for (const [name, m] of Object.entries(MEASURES)) {
    const { named, called } = inside(m.dax);
    assert.deepEqual([...called].sort(), [...m.uses].sort(), `${name} calls`);
    assert.deepEqual([...named].sort(), [...m.columns].sort(), `${name} reads`);
    for (const c of named) assert.ok(columns.has(c), `${name} names ${c}, which isn’t in the model`);
  }
  // Status is the one calculated column, and the picture shows what it reads
  const status = inside(writtenStatus);
  assert.deepEqual(TABLES.flatMap((t) => t.columns.filter((c) => c.dax).map((c) => c.name)), ["Status"]);
  assert.deepEqual([...status.called], ["Today"]);
  for (const c of status.named) assert.ok(reads("status").columns.has(c), c);
  for (const [id, look] of Object.entries(LOOKS)) {
    if (look.reads) assert.ok(columns.has(look.reads), look.reads);
    assert.ok(look.reads || look.measure, `${id} comes from nowhere`);
  }
  // The names on the masked page are the names in the model
  for (const c of COLUMNS) assert.ok(MEASURES[c.name as keyof typeof MEASURES]?.seen || TABLES.some((t) => t.columns.some((x) => x.name === c.name && x.seen)), c.name);
  const used = new Set(["Today", ...Object.values(LOOKS).flatMap((l) => (l.measure ? chain(l.measure) : []))]);
  assert.deepEqual(NAMES.filter((n) => !used.has(n)), [], "every measure ends up on the page");
});

test("pricing: the code fits its window, and colouring it changes no character", () => {
  for (const [name, dax] of [...NAMES.map((n) => [n, written(n)]), ["Status", writtenStatus]]) {
    for (const line of dax.split("\n")) assert.ok(line.length <= 52, `${name}: ${line.length} characters`);
    assert.equal(text(daxHtml(dax)), dax);
    // Microsoft leaves only signs and commas black, so a word without a colour is one that the rules don’t know
    assert.match(text(daxHtml(dax).replace(/<span class="\w+">[^<]*<\/span>/g, "")).replace(name, ""), /^[-\s=+*/&,<>]*$/, name);
  }
  for (const [tab, q] of Object.entries(QUERIES))
    for (const who of [-1, ...CHOICES.keys()])
      for (const product of [-1, ...PRODUCTS.keys()]) {
        const sql = q.sql(at({ who, product }));
        for (const line of sql.split("\n")) assert.ok(line.length <= 52, `${tab}: ${line.length} characters`);
        assert.equal(text(sqlHtml(sql)), sql);
      }
});

test("pricing: the measures agree with the rows on the page", () => {
  for (let day = 1; day <= DAYS; day += 7) {
    const rows = filtered(all, day);
    for (const r of rows) assert.deepEqual(PRICES.map((name) => priceOf(name, [r])), [r.before, r.after, r.saves, r.total], r.code);
    assert.deepEqual(PRICES.map((name) => priceOf(name, [])), [null, null, null, null]);
    assert.ok(Math.abs(priceOf("Savings (Tot)", rows)! - rows.reduce((n, r) => n + (r.before - r.after) * r.months, 0)) < 1e-6);
  }
});

test("pricing: an offer that shouldn’t be quoted stops at Fabric, and a good one reaches the page", () => {
  const send = (fault: Fault) => at({ fault, stop: sendTo(at({ fault }), TALK).stop });
  const listed = (tab: Query, fault: Fault): number => expected(tab, send(fault)).length;
  for (const fault of ["noend", "dear"] as const) {
    assert.deepEqual([send(fault).stop, arrived(send(fault)), forms(send(fault))[0][0]], [FABRIC, false, "Left out"]);
    assert.deepEqual([listed("offers", fault), listed("out", fault)], [listed("offers", "") - 1, listed("out", "") + 1]);
    assert.equal(offersOn(send(fault)).length, OFFERS.length);
  }
  for (const fault of ["", "twice"] as const) {
    assert.ok(arrived(send(fault)));
    const mineOn = rowsOn({ ...send(fault), product: PLANS[demo.initial.to].product }).filter((r) => r.code === mine(send(fault)).code);
    assert.deepEqual(mineOn.map((r) => [r.status, r.months]), [["Active", 24]]);
  }
  // Listed twice, only the older copy is left out
  assert.deepEqual([listed("offers", "twice"), listed("out", "twice")], [listed("offers", ""), listed("out", "") + 1]);
  // Nobody refreshed it for three days, so it says Active and has no days left
  const late = send("late");
  const stale = read(mine(late), late.day, loadedOn(late));
  assert.deepEqual([loadedOn(late), stale.status, stale.days], [late.day - LATE, "Active", null]);
});

test("pricing: the board counts every offer that is on", () => {
  for (const day of [1, DAY, DAYS]) {
    const cells = coverage(at({ day })).flat();
    const on = filtered({ ...all, status: "Active" }, day);
    // An offer open to both is counted for consumers and for businesses
    assert.equal(cells.reduce((n, c) => n + c.rows.length, 0), on.length + on.filter((r) => r.open === "Both").length);
    assert.equal(cells.length, PRODUCTS.length * 2);
  }
});
