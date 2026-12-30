import assert from "node:assert/strict";
import { test } from "node:test";
import { daxHtml, sqlHtml } from "../lib/microsoft.ts";
import { trial } from "../lib/trial.ts";
import { CHARTS } from "./charts.ts";
import { MONTHS, STARS, SURVEYS, TEAM } from "./data.ts";
import { demo } from "./demo.ts";
import { pullTo } from "./flow.ts";
import { JOINS, MEASURES, NAMES, TABLES, down, written, type MeasureName } from "./measures.ts";
import { course, needed, path, read, score, tally } from "./model.ts";
import { QUERIES } from "./query.ts";
import { monthsOn } from "./report.ts";
import { reads } from "./semantic.ts";
import { FABRIC, PEOPLE, arrived, sentSurvey } from "./sent.ts";
import { valueOf } from "./values.ts";
import { PAIR } from "./why.ts";

await trial("nps");

const ALL = [...MONTHS.keys()];
const JUNE = [5];
const [D, K] = PAIR;
const text = (html: string): string => html.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

test("nps: the made-up team tells the story the page tells", () => {
  assert.equal(SURVEYS.length, 1782);
  assert.equal(TEAM.length, 18);
  // Two people on one score: K slides every month on many surveys, and D jumps about on a few.
  assert.deepEqual([score(tally(JUNE, D)), score(tally(JUNE, K))], [50, 50]);
  const [d, k] = [course(ALL, D), course(ALL, K)];
  assert.ok(k.path.every(([, v], i) => !i || v < k.path[i - 1][1]), "K has to fall every month");
  assert.ok(d.by > 0 && d.swing! > 1.5 * k.swing!, "D has to climb, and to swing far more than K");
  assert.ok(tally(JUNE, K).n >= 3 * tally(JUNE, D).n, "K needs the surveys behind it");
  assert.ok(read(JUNE, K).need[2]! > read(JUNE, D).need[2]!);
});

test("nps: one more advocate than needed is never asked for, and one fewer is never enough", () => {
  for (const who of TEAM.keys())
    for (const m of ALL) {
      const t = tally([m], who);
      if (!t.n) continue;
      for (const [, cut] of STARS) {
        const x = needed(t, cut)!;
        const after = (more: number): number => score({ ...t, n: t.n + more, a: t.a + more })!;
        assert.ok(after(x) >= cut);
        if (x) assert.ok(after(x - 1) < cut);
      }
    }
});

test("nps: the model’s picture matches its DAX", () => {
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
    assert.ok(reads({ ...demo.initial, chart: c.n }).tables.has("Surveys"));
  }
  const used = new Set(CHARTS.flatMap((c) => down([c.measure, ...c.also])));
  assert.deepEqual(NAMES.filter((n) => !used.has(n)), ["Last Refresh"], "every other measure ends up in a chart");
});

test("nps: the code fits its window, and colouring it changes no character", () => {
  for (const name of NAMES) {
    for (const line of written(name).split("\n")) assert.ok(line.length <= 52, `${name}: ${line.length} characters`);
    assert.equal(text(daxHtml(written(name))), written(name));
  }
  for (const q of Object.values(QUERIES)) {
    for (const line of q.sql.split("\n")) assert.ok(line.length <= 52, `${q.name}: ${line.length} characters`);
    assert.equal(text(sqlHtml(q.sql)), q.sql);
  }
  assert.match(sqlHtml("SELECT ROW_NUMBER() AS n -- one\nWHERE x >= 9 AND y = 'a'"), /class="k">SELECT<.*class="f">ROW_NUMBER<.*class="c">-- one<[\s\S]*class="o">&gt;=<.*class="n">9<.*class="o">AND<.*class="s">'a'</);
  const parts = (html: string): string[] => [...html.matchAll(/<span class="(\w+)">([^<]+)</g)].filter(([, cls]) => cls !== "dent").map(([, cls, word]) => `${cls} ${word}`);
  assert.deepEqual(parts(daxHtml("Best 3 =\nVAR Net = [Score (%)]\nRETURN\n    DIVIDE ( Net, MAX ( Surveys[Score] ) )")), [
    "k VAR", "v Net", "b1 [", "m Score ", "b2 (", "m %", "b2 )", "b1 ]",
    "k RETURN", "f DIVIDE", "b1 (", "v Net", "f MAX", "b2 (", "t Surveys", "b3 [", "t Score", "b3 ]", "b2 )", "b1 )",
  ]);
  // Microsoft leaves only signs and commas black, so a word without a colour is one that the rules don’t know
  for (const name of NAMES) assert.match(text(daxHtml(written(name)).replace(/<span class="\w+">[^<]*<\/span>/g, "")).replace(name, ""), /^[-\s=+*,<>]*$/, name);
});

test("nps: the results beside the DAX agree with the charts", () => {
  const sent = sentSurvey({ ...demo.initial, to: K, answer: 9 });
  for (const extra of [undefined, sent])
    for (const who of TEAM.keys())
      for (const months of [JUNE, [3, 4, 5], ALL]) {
        const of = (name: MeasureName): number | null => valueOf(name, months, who, extra);
        const r = read(months, who, extra);
        const c = course(months, who, extra);
        assert.deepEqual([of("Volume"), of("Score"), of("Stars")], [r.n || null, r.score, r.stars || null]);
        assert.deepEqual(STARS.map(([n]) => of(`Advocates required to reach ${n} stars` as MeasureName)), r.need.map((x) => x || null));
        assert.deepEqual([of("Avg Score"), of("Volatility")], [c.average, c.swing]);
        assert.equal(of("Store Average Score"), path(months, undefined, extra).length ? score(tally(months, undefined, extra)) : null);
      }
});

test("nps: a bad survey stops at Fabric, and a good one reaches every chart", () => {
  const at = (set: object) => ({ ...demo.initial, ...set });
  for (const fault of ["range", "stranger"] as const) {
    const s = at({ fault });
    assert.equal(pullTo(s, PEOPLE).stop, FABRIC);
    assert.equal(arrived(at({ fault, stop: PEOPLE })), undefined);
  }
  for (const fault of ["", "twice"] as const) assert.equal(arrived(at({ fault, stop: pullTo(at({ fault }), PEOPLE).stop }))?.score, 9);
  const before = read(monthsOn(at({})), K);
  const after = read(monthsOn(at({})), K, sentSurvey(at({ to: K })));
  assert.deepEqual([after.n - before.n, after.a - before.a], [1, 1]);
});
