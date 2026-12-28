import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import { facts as sqlFacts } from "./demo.ts";
import * as sql from "./model.ts";

await trial("sql");

// Figures written out in sentences, each worked out again from the data.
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
