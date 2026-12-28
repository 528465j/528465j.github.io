// What must hold at every cut-off, on all four sets of images. Runs in the build, in the tests and on the page.
import type { Check, CheckSet } from "../lib/checks.ts";
import { SETS, auc, cost, tally, type Scored, type Tally } from "./model.ts";

const NAMES = ["the sample", "the images where melanoma is rarer", "the images from the new camera", "the guessed scores"];
const CUTS = Array.from({ length: 100 }, (_, i) => i + 1);
const COSTS = [1, 5, 10, 20, 50, 100];

export const checks: CheckSet = {
  title: "Checks on the cut-off",
  over: "every cut-off from 1% to 100%, on four sets of 1,000 images",
  bug: "Plant a bug: flag only what scores above the line, not on it",
  run(bug) {
    const sets = SETS.map((images) => ({ images, tallies: CUTS.map((cut) => tally(images, cut, !bug)) }));
    const list: Check[] = [];
    const each = (name: string, holds: (images: readonly Scored[], t: Tally, cut: number, all: Tally[]) => boolean): void => {
      const bad = sets.flatMap(({ images, tallies }, which) => tallies.flatMap((t, i) => (holds(images, t, i + 1, tallies) ? [] : [`First failure: a cut-off of ${i + 1}% on ${NAMES[which]}.`])));
      list.push({ name, bad: bad.length, first: bad[0] ?? "", unit: ["cut-off", "cut-offs"] });
    };
    each("Every image is counted once: found, missed, checked for nothing, or rightly left alone", (images, t) => t.found + t.missed + t.needless + t.clear === images.length);
    each("An image that scores exactly the cut-off is flagged", (images, t, cut) => t.found + t.needless === images.filter((x) => x.score > cut || x.score === cut).length);
    each("A higher cut-off never finds more, and never adds a check", (_images, t, cut, all) => cut === 1 || (t.found <= all[cut - 2].found && t.needless <= all[cut - 2].needless));

    const lines = sets.map(({ tallies }) => COSTS.map((miss) => tallies.map((t) => cost(t, miss))).map((costs) => costs.indexOf(Math.min(...costs)) + 1));
    const rises = lines.flatMap((cuts, which) => cuts.flatMap((cut, i) => (i && cut > cuts[i - 1] ? [`First failure: a miss worth ${COSTS[i]} checks, on ${NAMES[which]}.`] : [])));
    list.push({ name: "When a miss costs more, the cheapest cut-off never goes up", bad: rises.length, first: rises[0] ?? "", unit: ["cost", "costs"] });

    const bent = SETS.flatMap((images, which) => (Math.abs(auc(images) - auc(images.map((x) => ({ ...x, score: x.score ** 2 })))) < 1e-12 ? [] : [`First failure: ${NAMES[which]}.`]));
    list.push({ name: "AUC reads only the order of the scores: squaring every score changes nothing", bad: bent.length, first: bent[0] ?? "", unit: ["set", "sets"] });
    return list;
  },
};
