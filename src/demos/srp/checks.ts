// What must hold however many numbers are kept. Runs in the build, in the tests and on the page.
import type { Check, CheckSet } from "../lib/checks.ts";
import { MOST, PAIRS, SCANS, SETS, draw, every, fewest, look, shrink, study, type Study, type Which } from "./model.ts";

const NAMES = ["one slice", "five slices", "the unlucky mix", "the stuck pixels"];
const COUNTS = Array.from({ length: MOST }, (_, i) => i + 1);

/** The planted bug: each scan gets a random mix of its own, so the numbers no longer line up. */
function apart(which: Which): Study {
  const { scans, mix } = look(which);
  return study(scans, mix, scans.map((s, i) => shrink(s.pixels, draw(100 + i, s.pixels.length))));
}

export const checks: CheckSet = {
  title: "Checks on the shrinking",
  over: `every count from 1 to ${MOST}, on four sets of ${SCANS} scans`,
  bug: "Plant a bug: draw a new random mix for each scan",
  run(bug) {
    const sets = Array.from({ length: SETS }, (_, which) => (bug ? apart(which as Which) : look(which as Which)));
    const list: Check[] = [];
    const add = (name: string, unit: [string, string], bad: string[]): void => void list.push({ name, bad: bad.length, first: bad[0] ? `First failure: ${bad[0]}.` : "", unit });

    add("Scans that look alike stay closer together than scans that don’t, once 35 numbers are kept", ["set", "sets"], sets.flatMap((s, which) => {
      const after = (list: number[]): number => list.reduce((n, i) => n + s.after[34][i], 0);
      const tenth = PAIRS.length / 10;
      return after(s.order.slice(0, tenth)) < after(s.order.slice(-tenth)) ? [] : [NAMES[which]];
    }));
    add("Shrinking doesn’t stretch distances: the average pair stays within 5% at 400 numbers", ["set", "sets"], sets.slice(0, 3).flatMap((s, which) => {
      const scale = every(s.scans[0].pixels.length) / MOST;
      const mean = s.before.reduce((n, before, i) => n + Math.sqrt((s.after[MOST - 1][i] * scale) / before), 0) / PAIRS.length;
      return Math.abs(mean - 1) < 0.05 ? [] : [`${NAMES[which]}, ${(100 * mean).toFixed(0)}%`];
    }));
    add("Making every scan 10 points brighter moves no distance", ["scan", "scans"], sets.flatMap((s, which) => {
      const lift = s.mix.map((m) => 10 * m.reduce((n, [, sign]) => n + sign, 0));
      return s.scans.flatMap((x, i) => {
        const brighter = shrink(x.pixels.map((v) => v + 10), s.mix);
        return brighter.every((v, k) => v - lift[k] === s.mixed[i][k]) ? [] : [`scan ${i + 1}, ${NAMES[which]}`];
      });
    }));
    add("The count the rule picks holds the limit, and one fewer breaks it", ["limit", "limits"], sets.flatMap(({ kept }, which) => [5, 10, 15, 20, 30].flatMap((limit) => {
      const k = fewest(kept, limit);
      const holds = COUNTS.filter((n) => kept[n - 1].nine <= limit / 100);
      const ok = k === null ? !holds.includes(MOST) : holds.length >= MOST - k + 1 && holds.slice(k - MOST - 1).every((n, i) => n === k + i) && !holds.includes(k - 1);
      return ok ? [] : [`${limit}% on ${NAMES[which]}`];
    })));
    add("Each mix uses about one pixel in 20 for a slice, and one in 45 for five slices", ["set", "sets"], sets.flatMap((s, which) => {
      const share = s.mix.reduce((n, m) => n + m.length, 0) / MOST / s.scans[0].pixels.length;
      return Math.abs(share * every(s.scans[0].pixels.length) - 1) < 0.03 ? [] : [NAMES[which]];
    }));
    return list;
  },
};
