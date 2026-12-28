import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import * as sales from "./model.ts";

await trial("sales");

// Figures written out in sentences, each worked out again from the data.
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
