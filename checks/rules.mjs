// The pages say the SQL and the Python give the same answers as the demo. This is where that is checked.
//   node checks/rules.mjs               every demo
//   node checks/rules.mjs melanoma      only the demos named
// The SQL runs in the same SQLite the page uses. The Python needs pandas: set PYTHON to choose which Python.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import initSqlJs from "sql.js";
import { num } from "../src/demos/lib/html.ts";
import * as cloud from "../src/demos/cloud/model.ts";
import { lab as cloudLab } from "../src/demos/cloud/lab.ts";
import { DAYS, iso, rate } from "../src/demos/ga4/model.ts";
import { lab as ga4Lab } from "../src/demos/ga4/lab.ts";
import { demo as healthDemo } from "../src/demos/health/demo.ts";
import { lab as healthLab } from "../src/demos/health/lab.ts";
import { PLACES as REGIONS } from "../src/demos/health/model.ts";
import { demo as melanomaDemo } from "../src/demos/melanoma/demo.ts";
import { lab as melanomaLab } from "../src/demos/melanoma/lab.ts";
import * as melanoma from "../src/demos/melanoma/model.ts";
import { SURVEYS, TEAM } from "../src/demos/nps/data.ts";
import { demo as npsDemo } from "../src/demos/nps/demo.ts";
import * as npsSql from "../src/demos/nps/query.ts";
import * as npsRun from "../src/demos/nps/run.ts";
import { sentId } from "../src/demos/nps/sent.ts";
import { DAYS as QUARTER, KINDS, PLANS, PRODUCTS as RANGE, longDate } from "../src/demos/pricing/data.ts";
import { demo as pricingDemo } from "../src/demos/pricing/demo.ts";
import { CHOICES } from "../src/demos/pricing/model.ts";
import * as pricingSql from "../src/demos/pricing/query.ts";
import * as pricingRun from "../src/demos/pricing/run.ts";
import { lab as ragLab } from "../src/demos/rag/lab.ts";
import * as rag from "../src/demos/rag/model.ts";
import { DAYS as MONTH_DAYS, JUNE, PRODUCTS, STORES } from "../src/demos/sales/data.ts";
import { demo as salesDemo } from "../src/demos/sales/demo.ts";
import { nextId, upTo } from "../src/demos/sales/orders.ts";
import * as salesSql from "../src/demos/sales/query.ts";
import * as salesRun from "../src/demos/sales/run.ts";
import { demo as segmentsDemo } from "../src/demos/segments/demo.ts";
import { lab as segmentsLab } from "../src/demos/segments/lab.ts";
import * as segments from "../src/demos/segments/model.ts";
import { demo as sqlDemo } from "../src/demos/sql/demo.ts";
import { lab as sqlLab } from "../src/demos/sql/lab.ts";
import { FIXES } from "../src/demos/sql/model.ts";
import { read as readDraft } from "../src/demos/agents/chart.ts";
import { demo as agentsDemo, people as onRecord } from "../src/demos/agents/demo.ts";
import { lab as agentsLab } from "../src/demos/agents/lab.ts";
import * as agents from "../src/demos/agents/model.ts";
import { demo as marketDemo } from "../src/demos/market/demo.ts";
import { lab as marketLab } from "../src/demos/market/lab.ts";
import * as market from "../src/demos/market/model.ts";
import { against, demo as revenueDemo } from "../src/demos/revenue/demo.ts";
import { lab as revenueLab, missing } from "../src/demos/revenue/lab.ts";
import * as revenue from "../src/demos/revenue/model.ts";
import { demo as srpDemo } from "../src/demos/srp/demo.ts";
import { lab as srpLab } from "../src/demos/srp/lab.ts";
import * as srp from "../src/demos/srp/model.ts";
import { demo as wganDemo } from "../src/demos/wgan/demo.ts";
import { lab as wganLab } from "../src/demos/wgan/lab.ts";
import * as wgan from "../src/demos/wgan/model.ts";

const SQL = await initSqlJs({ useOldExtensionFunctions: false });
const rule = (id) => readFileSync(new URL(`../src/demos/${id}/rule.sql`, import.meta.url), "utf8");
let failed = 0;
const report = (name, cases, bad) => {
  if (bad.length) failed++;
  console.log(`${bad.length ? "FAIL" : "ok  "} ${name}: ${num(cases)} cases${bad.length ? `, ${num(bad.length)} differ. First: ${bad[0]}` : ", all the same"}`);
};

function database(tables) {
  const db = new SQL.Database();
  for (const t of tables) {
    db.run(`create table ${t.name} (${t.columns.join(", ")})`);
    const put = db.prepare(`insert into ${t.name} values (${t.columns.map(() => "?").join(",")})`);
    db.run("begin");
    for (const r of t.rows) put.run(r);
    db.run("commit");
    put.free();
  }
  return db;
}
function rows(query, params) {
  const out = [];
  query.bind(params);
  while (query.step()) out.push(query.getAsObject());
  query.reset();
  return out;
}

/** Sends one of the Python checks what it needs, and waits for the list of cases that differ. */
function inPython(script, given) {
  const run = spawn(process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3"), ["-B", fileURLToPath(new URL(script, import.meta.url))]);
  let out = "";
  let err = "";
  run.stdout.on("data", (d) => (out += d));
  run.stderr.on("data", (d) => (err += d));
  run.stdin.on("error", () => {});
  const answer = new Promise((done) => {
    run.on("error", (e) => done([`it did not run: ${e.message}`]));
    run.on("close", (code) => done(code === 0 || code === 1 ? JSON.parse(out) : [`it did not run: ${err.trim().split("\n").at(-1)}`]));
  });
  answer.sent = new Promise((done) => run.stdin.on("close", done).end(JSON.stringify(given)));
  return answer;
}

const same = (a, b) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => a[k] === b[k]);

/** Runs a demo's SQL in many states and asks the demo itself whether each answer matches, the same way the page does. */
function agree(name, id, lab, states) {
  const bad = [];
  const ready = new Map();
  for (const s of states) {
    const tables = lab.tables(s);
    const key = JSON.stringify(tables);
    if (!ready.has(key)) ready.set(key, database(tables).prepare(rule(id)));
    const words = lab.agree(rows(ready.get(key), lab.params(s)), s);
    if (!words.startsWith("All ")) bad.push(`${JSON.stringify(s)}: ${words}`);
  }
  report(`${name}, SQL against the demo`, states.length, bad);
}

/** The three Telstra pages show queries on Fabric tables, so theirs sit in a schema called dbo. The first table can have its rows changed, or all of them can be filled again. */
function warehouse([first, ...others]) {
  const db = new SQL.Database();
  db.run("attach ':memory:' as dbo");
  const fill = (t, some) => {
    const put = db.prepare(`insert into ${t.name} values (${t.columns.map(() => "?").join(",")})`);
    for (const r of some) put.run(r);
    put.free();
  };
  for (const t of [first, ...others]) db.run(`create table ${t.name} (${t.columns.join(", ")})`);
  for (const t of others) fill(t, t.rows);
  const refill = (tables) => {
    for (const t of tables) {
      db.run(`delete from ${t.name}`);
      fill(t, t.rows);
    }
  };
  return { db, refill, empty: () => db.run(`delete from ${first.name}`), drop: (id) => db.run(`delete from ${first.name} where ${first.columns[0].split(" ")[0]} = ?`, [id]), add: (some) => fill(first, some) };
}

/** What the demo says for one range: each rated page, its group, and whether it is well clicked. */
const expected = (from, to) => {
  const r = rate(from, to);
  return Object.fromEntries(r.pages.filter((p) => p.rated).map((p) => [p.name, `${p.s} ${p.group} ${p.cps >= r.cps ? "yes" : "no"}`]));
};

const RULES = {
  async ga4() {
    const ranges = [];
    for (let from = 0; from < DAYS; from++) for (let to = from; to < DAYS; to++) ranges.push({ from: iso(from), to: iso(to), pages: expected(from, to) });

    // The Python rule on the same rows, a third of the ranges at a time. It runs while the SQL does.
    const SHARES = 3;
    const [{ columns, rows: pageDays }] = ga4Lab.tables();
    const python = Array.from({ length: SHARES }, (_, k) => inPython("ga4.py", { columns: columns.map((c) => c.split(" ")[0]), rows: pageDays, ranges: ranges.filter((_, i) => i % SHARES === k) }));
    await Promise.all(python.map((p) => p.sent));

    const query = database(ga4Lab.tables()).prepare(rule("ga4"));
    const bad = ranges.filter((r) => {
      const got = Object.fromEntries(rows(query, { ":date_from": r.from, ":date_to": r.to }).map((x) => [x.page, `${x.sessions} ${x.page_group} ${x.well_clicked}`]));
      return !same(got, r.pages);
    });
    report("GA4, SQL against the demo", ranges.length, bad.map((r) => `${r.from} to ${r.to}`));
    report("GA4, Python against the demo", ranges.length, (await Promise.all(python)).flat());
  },

  cloud() {
    // Every way to leave criteria out, then every weight on the tape for each criterion.
    const seven = cloud.ONCE.length;
    const cases = Array.from({ length: 2 ** seven }, (_, k) => cloud.ONCE.map((_, c) => (k >> c) & 1));
    for (let c = 0; c < seven; c++) for (let w = 2; w <= 10; w++) cases.push(cloud.ONCE.map((one, i) => (i === c ? w : one)));
    const bad = cases.filter((w) => {
      const { totals } = cloud.score(w);
      const db = database(cloudLab.tables({ w }));
      const got = rows(db.prepare(rule("cloud")), {});
      db.close();
      const top = Math.max(...totals);
      return got.length !== 3 || got.some((x) => {
        const mine = totals[cloud.PLATFORMS.indexOf(x.platform)];
        return x.points !== mine || x.behind !== top - mine || x.place !== 1 + totals.filter((t) => t > mine).length;
      });
    });
    report("Cloud platforms, SQL against the demo", cases.length, bad.map((w) => `weights ${w.join(" ")}`));
  },

  nps() {
    // Every person and answer, with each fault, sent through both queries. Only the visitor's own rows change between runs.
    const all = npsSql.inputs(npsDemo.initial);
    const { db, drop, add } = warehouse(all);
    add(all[0].rows.slice(0, SURVEYS.length));
    const queries = Object.entries(npsSql.QUERIES).map(([tab, q]) => [tab, db.prepare(q.sql)]);
    const bad = [];
    let n = 0;
    for (let to = 0; to < TEAM.length; to++)
      for (let answer = 0; answer <= 10; answer++)
        for (const fault of ["", "twice", "range", "stranger"]) {
          // An answer of 11 replaces the one picked, and a stranger replaces the person.
          if ((fault === "range" && answer) || (fault === "stranger" && to)) continue;
          const s = { ...npsDemo.initial, to, answer, fault };
          drop(sentId);
          add(npsSql.inputs(s)[0].rows.slice(SURVEYS.length));
          for (const [tab, query] of queries) {
            n++;
            if (!npsRun.same(rows(query, {}), npsRun.expected(tab, s))) bad.push(`${npsSql.QUERIES[tab].name}, ${TEAM[to]} given ${answer}, ${fault || "nothing wrong"}`);
          }
        }
    report("NPS, SQL against the report", n, bad);
  },

  sales() {
    // Every store and product on the day the page opens at, then every day of June, with each fault, through all three queries.
    const { db, empty, drop, add } = warehouse(salesSql.inputs(salesDemo.initial));
    const queries = Object.entries(salesSql.QUERIES).map(([tab, q]) => [tab, db.prepare(q.sql)]);
    const bad = [];
    let n = 0;
    for (let day = 1; day <= MONTH_DAYS[JUNE]; day++) {
      const known = upTo(day).length;
      empty();
      add(salesSql.inputs({ ...salesDemo.initial, day })[0].rows.slice(0, known));
      const whole = day === salesDemo.initial.day;
      for (const store of whole ? STORES.keys() : [day % STORES.length])
        for (const to of whole ? PRODUCTS.keys() : [day % PRODUCTS.length])
          for (const fault of ["", "twice", "cancelled", "other"]) {
            // Something that isn’t a core product replaces the one picked.
            if (whole && fault === "other" && to) continue;
            const s = { ...salesDemo.initial, day, store, to, units: 1 + ((day + store + to) % 5), fault };
            drop(nextId(day));
            add(salesSql.inputs(s)[0].rows.slice(known));
            for (const [tab, query] of queries) {
              n++;
              if (!salesRun.same(rows(query, {}), salesRun.expected(tab, s))) bad.push(`${salesSql.QUERIES[tab].name} on ${day} June, ${PRODUCTS[to]} in ${STORES[store]}, ${fault || "nothing wrong"}`);
            }
          }
    }
    report("Sales, SQL against the report", n, bad);
  },

  pricing() {
    // The visitor’s offer on every plan, written every way, on the day the page opens at. Then every choice in the slicers, on every day, with each fault.
    const { db, refill } = warehouse(pricingSql.inputs(pricingDemo.initial));
    const ready = new Map();
    const bad = [];
    let n = 0;
    const ask = (tab, s) => {
      const text = pricingSql.QUERIES[tab].sql(s);
      if (!ready.has(text)) ready.set(text, db.prepare(text));
      n++;
      if (!pricingRun.same(rows(ready.get(text), {}), pricingRun.expected(tab, s))) bad.push(`${pricingSql.QUERIES[tab].name} on ${longDate(s.day)}, ${PLANS[s.to].name}, ${s.way}, ${s.fault || "nothing wrong"}, choices ${s.who} and ${s.product}`);
    };
    const FAULTS = ["", "twice", "noend", "dear", "late"];
    for (let day = 1; day <= QUARTER; day++)
      for (const [f, fault] of FAULTS.entries()) {
        const whole = day === pricingDemo.initial.day;
        const turn = day * FAULTS.length + f;
        for (const to of whole ? PLANS.keys() : [turn % PLANS.length])
          for (const way of whole ? KINDS : [KINDS[(turn >> 2) % KINDS.length]]) {
            const s = { ...pricingDemo.initial, day, to, way, fault };
            refill(pricingSql.inputs(s));
            ask("offers", s);
            ask("out", s);
            for (let who = -1; who < CHOICES.length; who++) for (let product = -1; product < RANGE.length; product++) ask("lookup", { ...s, who, product });
          }
      }
    report("Pricing, SQL against the page", n, bad);
  },
  sql() {
    // Every set of fixes, on the orders as they came and with June loaded twice.
    const states = [];
    for (let off = 0; off < 2 ** FIXES.length; off++) for (const twice of [0, 1]) states.push({ ...sqlDemo.initial, n: FIXES.length, off, twice });
    agree("SQL insights", "sql", sqlLab, states);
  },

  async segments() {
    // One to ten groups, on each set of customers, with and without a common scale.
    const cases = [0, 1, 2].flatMap((which) => [true, false].map((scaled) => ({ which, scaled, fits: segments.fitted(which, scaled) })));
    const python = inPython("segments.py", {
      customers: segments.SETS.map((list) => list.map((c) => [c.age, c.income])),
      cases: cases.map(({ which, scaled, fits }) => ({ which, scaled, stop: segments.stopAt(fits), groups: fits.map((f) => [...f.group]), explained: fits.map((f) => f.explained) })),
    });
    await python.sent;
    const states = [];
    for (const { which, scaled } of cases) for (let k = 1; k <= segments.MOST; k++) states.push({ ...segmentsDemo.initial, which, raw: scaled ? 0 : 1, k });
    agree("Segmentation", "segments", segmentsLab, states);
    report("Segmentation, Python against the demo", states.length, await python);
  },

  health() {
    // Every question and place, in both surveys, with the blanks counted and left out.
    const questions = healthDemo.view(healthDemo.initial, { w: 820, h: 430, text: 14.5, track: 1396, present: false }).tape.ticks.length;
    const states = [];
    for (let q = 0; q < questions; q++) for (const pick of REGIONS.keys()) for (const before of [0, 1]) for (const drop of [0, 1]) states.push({ ...healthDemo.initial, q, pick, before, drop });
    agree("Mental health", "health", healthLab, states);
  },

  async melanoma() {
    // Every cut-off for each cost of a miss, on each set of images.
    const costs = [1, 5, 10, 20, 50, 100];
    const python = inPython(
      "melanoma.py",
      melanoma.SETS.map((list, i) => ({
        name: `set ${i}`,
        score: list.map((x) => x.score),
        melanoma: list.map((x) => x.melanoma),
        tallies: melanoma.every(list).map((t) => [t.found, t.missed, t.needless]),
        cheapest: costs.map((miss) => [miss, melanoma.cheapest(list, miss)]),
        auc: melanoma.auc(list),
      })),
    );
    await python.sent;
    const states = [];
    for (const which of melanoma.SETS.keys()) for (const miss of costs) for (let cut = 1; cut <= 100; cut++) states.push({ ...melanomaDemo.initial, which, miss, at: miss, cut });
    agree("Melanoma", "melanoma", melanomaLab, states);
    report("Melanoma, Python against the demo", melanoma.SETS.length * (100 + costs.length + 1), await python);
  },

  async srp() {
    // Forty counts and every limit in Python. The SQL compares every pixel of every pair, so it takes a few of each.
    const limits = [5, 10, 15, 20, 30];
    const counts = Array.from({ length: 40 }, (_, i) => 10 * (i + 1) - (i ? 0 : 5));
    const sets = Array.from({ length: srp.SETS }, (_, which) => ({ which, study: srp.look(which) }));
    const python = inPython(
      "srp.py",
      sets.map(({ which, study }) => ({
        name: `set ${which}`,
        scans: study.scans.map((s) => s.pixels),
        mix: study.mix,
        moved: counts.map((k) => [k, study.kept[k - 1].nine]),
        fewest: limits.map((limit) => [limit, srp.fewest(study.kept, limit)]),
      })),
    );
    await python.sent;
    const states = sets.flatMap(({ which }) => [1, 5, 140, 400].map((kept) => ({ ...srpDemo.initial, which, kept })));
    for (const limit of limits) states.push({ ...srpDemo.initial, limit });
    agree("Random projection", "srp", srpLab, states);
    report("Random projection, Python against the demo", sets.length * (counts.length + limits.length + 1), await python);
  },

  async wgan() {
    // Every check of every run, scored on 160 points and on 20.
    const limits = [50, 60, 70, 80, 90];
    const states = [];
    for (const few of [0, 1]) {
      for (let start = 1; start <= wgan.STARTS; start++) states.push({ ...wganDemo.initial, start, few });
      for (const which of [1, 2, 3]) states.push({ ...wganDemo.initial, which, few });
    }
    const runs = states.map((s) => ({ s, name: `start ${s.start}, ${["as trained", "no penalty", "100 times the penalty", "a copy of four groups"][s.which]}, ${s.few ? "few points" : "all points"}`, model: "wasserstein" }));
    for (const { s } of [...runs]) if (!s.which) runs.push({ s, name: `the plain GAN, start ${s.start}, ${s.few ? "few points" : "all points"}`, model: "plain" });
    const python = inPython("wgan.py", {
      real: wgan.REAL,
      middles: wgan.MIDDLES,
      close: wgan.CLOSE,
      runs: runs.map(({ s, name, model }) => {
        const judged = wgan.report(model, s.start, s.which, s.few);
        return {
          name,
          points: wgan.made(model, s.start, s.which, s.few).map((points, i) => [i * wgan.EVERY, points]),
          judged: judged.map((c) => ({ score: c.total, counts: c.counts })),
          stops: limits.map((limit) => [limit, wgan.stopAt(judged, limit)]),
        };
      }),
    });
    await python.sent;
    agree("Wasserstein GAN", "wgan", wganLab, states.flatMap((s) => limits.flatMap((limit) => Array.from({ length: wgan.CHECKS }, (_, i) => ({ ...s, limit, asked: limit, at: i * wgan.EVERY })))));
    report("Wasserstein GAN, Python against the demo", runs.length * (wgan.CHECKS + limits.length), await python);
  },

  market() {
    // Every date the report can carry, each way back, with the records of that day and of today, and with a price typed wrong.
    const states = market.DAYS.flatMap((day) => market.WINDOWS.flatMap((days) => [0, 1].flatMap((late) => [0, 1].map((typo) => ({ ...marketDemo.initial, day, days, late, typo })))));
    agree("Property prices", "market", marketLab, states);
  },

  async revenue() {
    // Every week, against the week before and a year before, in both orders, and with a Saturday missing.
    const two = [0, 1];
    const states = Array.from({ length: revenue.WEEKS }, (_, week) => week).flatMap((week) => two.flatMap((back) => two.flatMap((order) => two.map((lost) => ({ ...revenueDemo.initial, week, back, order, lost })))));
    const [tickets, snacks] = revenueLab.tables(revenueDemo.initial).map((t) => t.rows);
    const python = inPython("revenue.py", {
      tickets,
      snacks,
      cases: states.map((s) => {
        const now = revenue.total(s.week, s.lost ? revenue.SATURDAY : -1);
        return { this_week: revenue.iso(s.week), other_week: revenue.iso(against(s)), prices_first: !!s.order, missing: missing(s), reasons: { ...revenue.reasons(now, revenue.total(against(s)), s.order), days_loaded: now.days } };
      }),
    });
    await python.sent;
    agree("Weekly takings", "revenue", revenueLab, states);
    report("Weekly takings, Python against the demo", states.length, await python);
  },

  async agents() {
    // Every count on the tape and a missing one, with rounding and without.
    const states = [0, 1].flatMap((exact) => [...agents.COUNTS.map((v) => ({ v, lost: 0 })), { v: agents.WRITTEN, lost: 1 }].map((set) => ({ ...agentsDemo.initial, ...set, exact })));
    const python = inPython(
      "agents.py",
      states.map((s) => ({
        name: `${s.lost ? "no count" : `${s.v} volunteers`}${s.exact ? ", no rounding" : ""}`,
        year: agents.YEAR,
        garden: Object.fromEntries([...agents.EARLIER, { ...agents.NOW, volunteers: onRecord(s) }].map((y) => [y.year, y])),
        claims: agents.claimsFor(s.exact),
        results: Object.fromEntries(readDraft(onRecord(s), s.exact).map((l) => [l.claim.line, l.result])),
        known: Object.fromEntries(agents.figures(onRecord(s))),
      })),
    );
    await python.sent;
    agree("Document workflow", "agents", agentsLab, states);
    report("Document workflow, Python against the demo", states.length, await python);
  },

  async rag() {
    // Every length and share, both ways to match and to ask, with and without last year's pages.
    const read = [1, 2, 3, 5];
    const ways = [];
    for (const share of [0, 10, 20]) for (const length of rag.LENGTHS) for (const by of ["meaning", "words"]) for (const other of [0, 1]) for (const old of [0, 1]) ways.push({ length, share, by, other, old });
    const python = inPython(
      "rag.py",
      ways.map((w) => ({
        name: JSON.stringify(w),
        ...w,
        documents: [[0, rag.SIZE - 1], ...(w.old ? [[rag.SIZE, rag.WORDS.length - 1]] : [])],
        terms: rag.TERMS,
        passages: rag.passages(w),
        questions: rag.QUESTIONS.slice(0, rag.TESTS).map((q, i) => ({
          id: i + 1,
          answer: q.answer,
          scores: w.by === "meaning" ? rag.scoresFor(w, i) : null,
          terms: rag.terms(w.other ? q.other : q.ask),
          read: read.map((k) => [k, rag.outcome({ ...w, k }, i).read, rag.outcome({ ...w, k }, i).found]),
        })),
      })),
    );
    await python.sent;
    agree("Assistant", "rag", ragLab, ways.flatMap((w) => read.map((k) => ({ ...w, k }))));
    report("Assistant, Python against the demo", ways.length * rag.TESTS * read.length, await python);
  },
};

const asked = process.argv.slice(2);
const names = asked.length ? asked : Object.keys(RULES);
if (names.length === 1) {
  const check = RULES[names[0]];
  if (check) await check();
  else report(`There is no demo called ${names[0]}`, 0, ["check the name"]);
  process.exit(failed ? 1 : 0);
}

// Each demo in a process of its own, as many at a time as there are processors.
const waiting = [...names];
const alone = (name) =>
  new Promise((done) => {
    const run = spawn(process.execPath, [fileURLToPath(import.meta.url), name], { stdio: ["ignore", "inherit", "inherit"] });
    run.on("close", (code) => {
      if (code) failed++;
      done();
    });
  });
await Promise.all(
  Array.from({ length: availableParallelism() }, async () => {
    while (waiting.length) await alone(waiting.shift());
  }),
);
process.exit(failed ? 1 : 0);
