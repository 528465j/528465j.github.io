import assert from "node:assert/strict";
import { test } from "node:test";
import { num } from "../lib/html.ts";
import { daxHtml } from "../lib/microsoft.ts";
import { trial } from "../lib/trial.ts";
import { CHARTS, KEYS } from "./charts.ts";
import { CASES } from "./checks.ts";
import { MODEL, passes, reads, valueHere } from "./context.ts";
import { ACT, ALL, BY_AGE, BY_AREA, BY_SEX, COUNSELLOR, DEATHS, DISTRESS, ESTIMATE, GAP, GP, IN_TOTAL, LIFE, LIFE_PLACES, MEASURED, NSW, NT, PLACES, PREJUDICE, QLD, RATE, SA, SEXES, SPLIT_FROM, TAS, VIC, WA, WINDOWS } from "./data.ts";
import { demo, type Fault, type State } from "./demo.ts";
import { CAUGHT, factsFor, misspelt, mistyped, typoAt } from "./faults.ts";
import { FIGS, PQ, raw, stepGrid, wasThere } from "./files.ts";
import { PEOPLE_WHO_PLAN, STOPS, sendTo } from "./flow.ts";
import { MEASURES, NAMES, chain, written } from "./measures.ts";
import { ASKS, LAST, lifeFor, near, ranks, tooClose, topOf } from "./model.ts";
import { topReason } from "./report.ts";
import { resultOf } from "./results.ts";
import { FACTS, FILE_2024, JOINS, SHARED, TABLES, at as column, keyOf } from "./tables.ts";
import { plainSum, shownAs } from "./values.ts";
import { EVERY, firsts, highest, order } from "./why.ts";

await trial("health");

const text = (html: string): string => html.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const at = (set: Partial<State>): State => ({ ...demo.initial, ...set });
const ask = (id: string) => ASKS.find((a) => a.id === id)!;

test("health: seven questions send help to five different places", () => {
  assert.equal(EVERY, ASKS.length);
  assert.deepEqual(ASKS.map((a) => topOf(a.values)), [QLD, WA, SA, ACT, ACT, ACT, NT]);
  assert.deepEqual(firsts(EVERY), [QLD, WA, SA, ACT, NT]);
  // What can’t be told apart from the first, once both margins count
  assert.deepEqual(near(ask("count")), []);
  assert.deepEqual(near(ask("rate")), []);
  assert.deepEqual(near(ask("distress")), [NSW, VIC, QLD, WA, TAS, ACT]);
  assert.deepEqual(near(ask("gp")), [VIC, SA, TAS]);
  assert.deepEqual(near(ask("counsellor")), [NSW, VIC, WA, SA, TAS]);
  assert.deepEqual(near(ask("prejudice")), [NSW, VIC, QLD, WA, SA, NT]);
  assert.deepEqual(near(ask("gap")), [WA]);
  // The gap puts the four places in one order, whichever sex it is asked for
  const gapOrder = (x: number): number[] => LIFE_PLACES.slice(0, 4).sort((a, b) => GAP[x][MEASURED - 1][LIFE_PLACES.indexOf(b)] - GAP[x][MEASURED - 1][LIFE_PLACES.indexOf(a)]);
  assert.deepEqual(gapOrder(0), gapOrder(1));
  for (const a of ASKS) {
    const list = order(a);
    assert.equal(list[0], topOf(a.values));
    list.forEach((p, i) => assert.ok(!i || a.values[list[i - 1]]! >= a.values[p]!));
  }
  assert.deepEqual([highest(NSW).rank, highest(NSW).asks.map((a) => a.id)], [2, ["count"]]);
  assert.deepEqual(highest(ACT).asks.map((a) => a.id), ["gp", "counsellor", "prejudice"]);
});

test("health: what the steps and the answers say is true", () => {
  assert.deepEqual([ranks(ask("count").values)[NSW], ranks(ask("rate").values)[NSW]], [2, 5]);
  // A death in 2018 is in five of the periods
  assert.equal(WINDOWS.filter((w) => +w.slice(0, 4) <= 2018 && +w.slice(-4) >= 2018).length, 5);
  // In the ACT, the margin is so wide that no other place can be told apart from it
  for (const p of PLACES.keys()) assert.ok(tooClose(DISTRESS.share[ACT]!, DISTRESS.margin[ACT]!, DISTRESS.share[p]!, DISTRESS.margin[p]!), PLACES[p].name);
  assert.deepEqual(plainSum("NSW").sum, 5400);
  assert.equal(LIFE_PLACES.length, 5);
  assert.equal(FILE_2024.length, 12);
  assert.equal(new Set(FILE_2024.flatMap((t) => t.time ?? [])).size, 4);
  assert.equal(new Set(FILE_2024.flatMap((t) => t.place ?? [])).size, 2);
  // Each file’s figures sit in one of the three tables, and every chart of 2024 has one
  for (const t of FILE_2024) assert.ok(FACTS.some((f) => f.name === t.now), t.name);
  assert.deepEqual([...new Set(FILE_2024.map((t) => t.chart).filter(Boolean))].sort((a, b) => a - b), CHARTS.filter((c) => c.page !== null).map((c) => c.n));
});

test("health: the sentences read right for every place", () => {
  const say = (set: Partial<State>): string => text(Object.values(demo.view(at(set), { present: false }).parts!).join("\n"));
  const sets: Partial<State>[] = [{ page: 0 }, { page: 0, years: 0 }, { page: 1 }, { page: 2 }, { stop: MODEL, fault: "swap" }, { stop: MODEL, fault: "typo" }, { stop: 4 }, { stop: 4, fig: 1 }, { stop: 4, fig: 2 }, { stop: 5 }, { clue: 0 }, ...NAMES.map((measure) => ({ measure }))];
  for (const place of PLACES.keys()) {
    for (const set of sets) {
      // The two territories take “the” inside a sentence, and first is “the highest”, not “the 1st highest”
      const slip = say({ place, ...set }).match(/.{0,30}(?:\b(?:in|for|than) (?:Northern|Australian Capital) Territory|\b(?:Northern|Australian Capital) Territory (?:has|is) |1st (?:most|highest)|undefined|NaN).{0,30}/g)?.filter((x) => !/[Tt]he (?:Northern|Australian Capital) Territory/.test(x));
      assert.deepEqual(slip ?? [], [], `${PLACES[place].name}, ${JSON.stringify(set)}`);
    }
    // A place is only sent to its rate when it has one
    assert.equal(/shows its rate/.test(say({ place, stop: 4 })), RATE[LAST][place] !== null, PLACES[place].name);
    // One decimal is published for these, so one is shown, even when it is a nought
    assert.match(say({ place, page: 1 }), new RegExp(`${GP.share[place]!.toFixed(1)}% of people went without a GP they needed, and ${COUNSELLOR.share[place]!.toFixed(1)}% of adults`));
  }
  // The first three answers name figures of the newest five years, whichever ones were open
  for (const q of demo.questions.slice(0, 3)) assert.equal(q.set!.years, demo.initial.years, q.q);
  assert.equal(demo.initial.years + SPLIT_FROM, LAST);
});

test("health: the star’s tables join, and nothing in them is left over", () => {
  for (const f of FACTS) {
    for (const d of SHARED) {
      const i = column(f, keyOf(d));
      if (i < 0) continue;
      const keys = new Set(d.rows.map((r) => r[column(d, keyOf(d))]));
      for (const r of f.rows) assert.ok(keys.has(r[i]), `${f.name}: ${r[i]} is not in ${d.name}`);
    }
    // One row for each set of keys
    const own = SHARED.map((d) => column(f, keyOf(d))).filter((i) => i >= 0);
    assert.equal(new Set(f.rows.map((r) => own.map((i) => r[i]).join("|"))).size, f.rows.length, f.name);
  }
  for (const d of SHARED) assert.equal(new Set(d.rows.map((r) => r[column(d, keyOf(d))])).size, d.rows.length, d.name);
  assert.deepEqual(FACTS.map((f) => f.rows.length), [535, 172, 100]);
  assert.ok(CASES.length > 700, `${CASES.length} figures`);
});

test("health: the model’s picture matches its DAX", () => {
  const columns = new Set(TABLES.flatMap((t) => t.columns.map((c) => `${t.name}[${c.name}]`)));
  for (const j of JOINS) assert.ok(columns.has(j.one) && columns.has(j.many), `${j.one} to ${j.many}`);
  for (const [name, m] of Object.entries(MEASURES)) {
    const named = new Set([...m.dax.matchAll(/(?:'([^']+)'|\b([A-Z]\w*))\[([^\]]+)\]/g)].map((x) => `${x[1] ?? x[2]}[${x[3]}]`));
    const called = new Set([...m.dax.matchAll(/(?<![\w'])\[([^\]]+)\]/g)].map((x) => x[1]).filter((n) => !["Slope1", "Intercept"].includes(n)));
    for (const c of named) assert.ok(columns.has(c), `${name} names ${c}, which isn’t in the model`);
    assert.deepEqual([...called].sort(), [...m.uses].sort(), `${name} calls`);
    // Counting rows and clearing a table name no column, so the picture may add the table’s own.
    for (const c of named) assert.ok(m.columns.includes(c), `the picture leaves out ${c} for ${name}`);
    for (const c of m.columns) assert.ok(columns.has(c), `the picture shows ${c} for ${name}`);
  }
  assert.equal(CHARTS.length, KEYS);
  for (const c of CHARTS) {
    for (const m of [c.measure, ...c.also]) assert.ok(MEASURES[m], `chart ${c.n} uses ${m}`);
    for (const by of c.by) assert.ok(columns.has(by), `chart ${c.n} is split by ${by}`);
    const { tables } = reads(at({ chart: c.n }));
    for (const t of ["Places", "People"]) assert.ok(tables.has(t), `chart ${c.n} reads ${t}`);
  }
  const used = new Set(CHARTS.flatMap((c) => [c.measure, ...c.also].flatMap(chain)));
  const checks = NAMES.filter((n) => MEASURES[n].folder === 3);
  assert.deepEqual(NAMES.filter((n) => !used.has(n) && !checks.includes(n)), [], "every measure ends up in a chart, or checks the load");
});

test("health: what each chart gets back from the model is what was published", () => {
  const cell = (v: number | null, digits = 0): string => (v === null ? "Blank" : digits ? v.toFixed(digits) : num(v));
  const column = (n: number, s: State, i = 1): string[] => resultOf(n, s).rows.map((r) => r.cells[i]);
  for (const place of PLACES.keys())
    for (const sex of SEXES.keys())
      for (const years of [0, 4]) {
        const s = at({ place, sex, years });
        const w = years + SPLIT_FROM;
        assert.deepEqual(column(1, s), BY_SEX.map((x) => cell(x[years][place])));
        assert.deepEqual([column(2, s), column(2, s, 2)], [DEATHS[w].slice(0, ALL).map((v) => cell(v)), RATE[w].slice(0, ALL).map((v) => cell(v, 1))]);
        assert.deepEqual(column(3, s), BY_AGE.map((x) => cell(x[years][place])));
        assert.deepEqual(column(4, s), BY_AREA.map((x) => cell(x[years][place])));
        assert.deepEqual([column(5, s), column(6, s)], [GP, COUNSELLOR].map((m) => m.reasons.map((r) => cell(1000 * r[place]!))));
        assert.deepEqual([column(7, s), column(7, s, 2)], [PREJUDICE.map((x) => (x.share[place] === null ? "Blank" : `${x.share[place]}%`)), PREJUDICE.map((x) => (x.margin[place] === null ? "Blank" : `± ${x.margin[place]}`))]);
        assert.deepEqual(column(8, s).slice(0, 2), [`${DISTRESS.share[place]}%`, `± ${DISTRESS.margin[place]}`]);
        const { at: k } = lifeFor(place);
        assert.deepEqual(column(9, s), GAP[sex][MEASURED - 1].map((v) => cell(v, 1)));
        assert.deepEqual([column(10, s), column(10, s, 2)], [ESTIMATE[sex].map((r) => cell(r[k], 1)), ESTIMATE[sex].map((_, i) => cell(GAP[sex][i]?.[k] ?? null, 1))]);
        assert.deepEqual([1, 2, 3].map((i) => column(11, s, i)), [0, 1, 2].map((i) => LIFE[sex].map((r) => cell(r[k][i], 1))));
        for (const n of [2, 9]) assert.equal(resultOf(n, s).rows.filter((r) => r.mine).length, 1);
      }
  // The worked example follows the chart that is traced
  assert.deepEqual([6, 7, 8].map((chart) => shownAs(CHARTS[chart - 1].measure, valueHere(CHARTS[chart - 1].measure, at({ chart })))), [num(1000 * COUNSELLOR.reasons[topReason(COUNSELLOR, NSW)][NSW]!), "61%", "30.2%"]);
});

test("health: the code fits its window, and colouring it changes no character", () => {
  for (const name of NAMES) {
    for (const line of written(name).split("\n")) assert.ok(line.length <= 52, `${name}: ${line.length} characters`);
    assert.equal(text(daxHtml(written(name))), written(name));
    // Microsoft leaves only signs and commas black, so a word without a colour is one that the rules don’t know
    assert.match(text(daxHtml(written(name)).replace(/<span class="\w+">[^<]*<\/span>/g, "")).replace(name, ""), /^[-\s=+*,<>&|]*$/, name);
  }
});

test("health: each fault is caught by one check, and never gets past the model", () => {
  const checks = NAMES.filter((n) => MEASURES[n].folder === 3);
  for (const place of PLACES.keys())
    for (const sex of SEXES.keys())
      for (const years of [0, 4]) {
        const good = at({ place, sex, years });
        for (const c of checks) assert.ok(passes(c, good), `${c}, ${PLACES[place].name}`);
        assert.equal(sendTo(good, PEOPLE_WHO_PLAN).stop, STOPS.length - 1);
        for (const fault of Object.keys(CAUGHT) as Exclude<Fault, "">[]) {
          const s = at({ place, sex, years, fault });
          assert.equal(sendTo(s, PEOPLE_WHO_PLAN).stop, MODEL);
          for (const c of checks) assert.equal(passes(c, s), c !== CAUGHT[fault] && !(fault === "name" && c === CAUGHT.typo && IN_TOTAL.includes(place)), `${fault}, ${c}, ${PLACES[place].name}`);
          if (fault === "typo") assert.ok((valueHere(c0, s) as number) > 0);
          // One row is wrong, and every other one is as it was
          const now = factsFor(s);
          assert.equal(FACTS.reduce((n, f, i) => n + f.rows.filter((r, k) => r.some((v, j) => v !== now[i].rows[k][j])).length, 0), 1);
        }
      }
  assert.deepEqual([mistyped(276), mistyped(322), mistyped(130), mistyped(84)], [267, 232, 103, 48]);
  assert.deepEqual([misspelt("NSW"), misspelt("WA")], ["NWS", "AW"]);
  assert.deepEqual([typoAt(WA), typoAt(ACT)], [WA, NSW]);
});
const c0 = CAUGHT.typo;

test("health: the followed figure is on show in its file, and at every step of Power Query", () => {
  assert.deepEqual(PQ.map((p) => [p.length, p.filter((x) => x.seen).length]), FIGS.map(() => [6, 3]));
  for (const fig of FIGS.keys())
    for (const place of PLACES.keys())
      for (const sex of SEXES.keys())
        for (const years of [0, 4]) {
          const s = at({ fig, place, sex, years });
          const grids = [raw(s), ...PQ[fig].map((_, i) => stepGrid(s, i))];
          for (const [i, g] of grids.entries()) {
            assert.equal(g.rows.filter((r) => r.mine).length, 1, `${FIGS[fig].name}, ${PLACES[place].name}, step ${i - 1}`);
            assert.ok(g.rows.length <= 12 && g.first >= 1);
            for (const r of g.rows) assert.equal(r.cells.length, g.columns.length);
            if (g.size) assert.ok(g.first + g.rows.length - 1 <= g.size);
          }
          assert.deepEqual(grids.at(-1)!.size, FACTS[fig].rows.length);
          assert.equal(wasThere(s), fig !== 2 || place === NSW);
        }
  assert.deepEqual(FIGS.map((_, fig) => raw(at({ fig })).size), [80, 51, 48]);
  assert.deepEqual(ranks(ASKS[0].values)[NT], 4);
  assert.equal(LAST, WINDOWS.length - 1);
});
