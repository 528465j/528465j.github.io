import { chip, count, esc, num, patch, pct } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { chart, thousands } from "./chart.ts";
import { CUSTOMERS, MOST, SETS, STOP, byChance, fitted, groups, nameOf, stopAt, typical, worked, type Fit, type Which } from "./model.ts";

/** The tape runs a little past the last mark, so its number fits. */
const END = MOST - 0.5;
/** Fewer customers than this isn't a group worth a campaign. */
const TINY = 0.01;

export interface State extends BaseState {
  /** How many groups. */
  k: number;
  which: Which;
  /** 1 leaves years and dollars on their own scales. */
  raw: number;
  /** A customer, by position in the list. Their group is the one in red. -1 is none. */
  pick: number;
}

const BEST = stopAt(fitted(0, true));
/** The group that spends most for its size. */
const top = groups(0, true, BEST).reduce((a, b) => (b.money / b.size > a.money / a.size ? b : a));
const initial: State = { step: 0, chip: "groups", ask: 0, k: BEST, which: 0, raw: 0, pick: top.heart };

const nth = (n: number): string => `${n}${n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
/** Whole points, unless that would say nought. */
const points = (x: number): string => {
  const p = 100 * x;
  return p < 0.95 ? "under 1 point" : count(Math.round(p), "point");
};
const adds = (fits: Fit[], k: number): number => fits[k - 1].explained - fits[k - 2].explained;
const listOf = (s: State) => ({ fits: fitted(s.which, !s.raw), all: groups(s.which, !s.raw, s.k) });
const redOf = (s: State): number => (s.pick < 0 ? -1 : fitted(s.which, !s.raw)[s.k - 1].group[s.pick]);

/** What is wrong with these groups, if anything, before asking how many there should be. */
type Fault = "scale" | "tiny" | "chance" | "";
function faultOf(s: State): Fault {
  if (s.raw) return "scale";
  const { fits, all } = listOf(s);
  if (all.some((g) => g.size < TINY)) return "tiny";
  const best = stopAt(fits);
  return fits[best - 1].explained - byChance(s.which)[best - 1].explained < STOP ? "chance" : "";
}

/** Age's part of the squared distances, when nothing is scaled. */
const ageSay = (which: Which): number => {
  const [a, b] = [typical(SETS[which].map((c) => c.age)) ** 2, typical(SETS[which].map((c) => c.income)) ** 2];
  return a / (a + b);
};

function say(s: State, fault: Fault): string {
  const { fits, all } = listOf(s);
  const many = chip("groups", count(s.k, "group"), s.chip);
  const { explained } = fits[s.k - 1];
  const share = chip("share", pct(explained, 0), s.chip);
  if (fault === "scale") return s.k === 1 ? `With no common scale, ${many} explains ${share} of the differences.` : `With no common scale, income decides these ${many}. Age has ${chip("age", pct(ageSay(s.which), 0), s.chip)} of the say.`;
  if (fault === "tiny") return `Look again: one of these ${many} is only ${chip("tiny", count(Math.min(...all.map((g) => g.n)), "customer"), s.chip)}.`;
  const explain = s.k === 1 ? "explains" : "explain";
  if (fault === "chance") return `${many} ${explain} ${share} here and ${chip("chance", pct(byChance(s.which)[s.k - 1].explained, 0), s.chip)} when shuffled, so ${s.k === 1 ? "it isn’t" : "they aren’t"} real.`;
  const best = stopAt(fits);
  const they = `${many} ${explain} ${share} of the differences`;
  const more = (k: number): string => {
    const words = points(adds(fits, k));
    return `${k > best && !words.startsWith("under") ? "only " : ""}${chip("adds", words, s.chip)}`;
  };
  if (s.k > best) return `${they}, but the ${nth(s.k)} added ${more(s.k)}.`;
  return `${they}. A ${nth(s.k + 1)} adds ${more(s.k + 1)}, so ${s.k === best ? "stop" : "keep going"}.`;
}

/** The lowest and highest whole-point lines that stop in the same place. */
function lines(fits: Fit[]): [number, number] {
  const same = Array.from({ length: 20 }, (_, i) => i + 1).filter((p) => stopAt(fits, p / 100) === stopAt(fits));
  return [Math.min(...same), Math.max(...same)];
}

function work(s: State, fault: Fault): string {
  const line = (words: string): string => `<span data-k="w">${words}</span>`;
  const { fits } = listOf(s);
  const { explained } = fits[s.k - 1];
  if (s.chip === "age" && fault === "scale") {
    const { which } = s;
    const [a, b] = [typical(SETS[which].map((c) => c.age)), typical(SETS[which].map((c) => c.income))];
    return line(`Customers are typically ${num(b)} dollars and ${num(a)} years from the average. Squared, that is ${num(b * b)} against ${num(a * a)}.`);
  }
  if (s.chip === "tiny" && fault === "tiny") {
    const typed = SETS[s.which].filter((c, i) => c.income !== CUSTOMERS[i].income);
    const worst = typed.reduce((a, b) => (b.income > a.income ? b : a));
    return line(`${typed.length} incomes were typed with an extra zero, such as $${num(worst.income)} for $${num(worst.income / 10)}.`);
  }
  if (s.chip === "chance" && fault === "chance") return line("The same customers, with their incomes dealt out again at random. Any link between age and income is gone.");
  if (s.chip === "share") {
    const all = 2 * SETS[s.which].length;
    if (s.k === 1) return line("One group compares everyone with the average customer, so nothing is explained yet.");
    if (s.raw) return line(`These groups remove ${pct(explained)} of the squared distance from the average, and nearly all of that distance is dollars.`);
    return line(`Squared distance from the centre: ${num(all)} with one group, ${num(all * (1 - explained))} with ${s.k}. (${num(all)} − ${num(all * (1 - explained))}) ÷ ${num(all)} = ${pct(explained)}.`);
  }
  if (s.chip === "adds" && !fault) {
    const to = s.k > stopAt(fits) ? s.k : s.k + 1;
    const [a, b] = [to - 1, to].map((n) => Math.round(1e4 * fits[n - 1].explained));
    return line(`${(b / 100).toFixed(2)}% with ${count(to, "group")} − ${(a / 100).toFixed(2)}% with ${to - 1} = ${((b - a) / 100).toFixed(2)} points.`);
  }
  const [lo, hi] = lines(fits);
  return line(`The rule: stop before the first group that adds less than ${100 * STOP} points.${fault ? "" : ` Any line from ${lo} to ${hi} points stops in the same place.`}`);
}

const ticks: Tick[] = Array.from({ length: MOST }, (_, i) => ({ at: i / END, size: "l", label: String(i + 1) }));

/** How much each extra group explains, above its number on the tape, with the line to stop at. */
function gains(s: State, lift: number): string {
  const { fits } = listOf(s);
  const list = Array.from({ length: MOST - 1 }, (_, i) => adds(fits, i + 2));
  const room = lift - 26;
  const most = Math.max(...list);
  const cut = (STOP / most) * room;
  const bars = list
    .map((v, i) => {
      const k = i + 2;
      const high = Math.max(2, (v / most) * room);
      // A short bar's number sits above the dashed line, not on it.
      const up = Math.max(high, v < STOP ? cut + 1 : 0) - high;
      return `<span class="gain${v >= STOP ? " big" : ""}${k === s.k ? " here" : ""}" data-k="g${k}" style="left:${((100 * (k - 1)) / END).toFixed(3)}%;height:${high.toFixed(1)}px"><b style="margin-bottom:${up.toFixed(1)}px">+${v < 0.0095 ? (100 * v).toFixed(1) : Math.round(100 * v)}</b></span>`;
    })
    .join("");
  const told = list.map((v, i) => `${nth(i + 2)} group: ${(100 * v).toFixed(1)} points`).join(". ");
  return `<div class="gains" data-k="gains" role="img" aria-label="How much each extra group explains. ${told}."><div class="cut" data-k="cut" style="bottom:${cut.toFixed(1)}px"><span>Stop under ${100 * STOP} points</span></div>${bars}</div>`;
}

function tape(s: State, size: Size): Tape {
  const lift = size.present ? 104 : 126;
  return { ticks, pins: gains(s, lift), lift, handles: [{ key: "k", at: (s.k - 1) / END, flag: count(s.k, "group"), name: "Number of groups", value: s.k, min: 1, max: MOST + 0.5 }] };
}

const range = ([a, b]: [number, number], unit: (x: number) => string): string => `${unit(a)} to ${unit(b)}`;
const years = (x: number): string => String(Math.round(x));

function words(s: State, fault: Fault): { title: string; text: string[] } {
  const { fits, all } = listOf(s);
  const best = stopAt(fits);
  if (fault === "scale") {
    const widest = all.reduce((a, b) => (b.ages[1] - b.ages[0] > a.ages[1] - a.ages[0] ? b : a));
    return {
      title: s.k === 1 ? "Dollars drown out years" : "Stripes, not groups",
      text: [
        `Dollars are far bigger than years, so K-means sees only income.${s.k > 1 ? ` Most of one group are ${range(widest.ages, years)}.` : ""}`,
        `The score for ${BEST} groups still rises, from ${pct(fitted(s.which, true)[BEST - 1].explained, 0)} to ${pct(fits[BEST - 1].explained, 0)}. A better score isn’t a better answer.`,
      ],
    };
  }
  if (fault === "tiny") {
    const small = all.reduce((a, b) => (b.n < a.n ? b : a));
    const joined = all.filter((g) => nameOf(g).endsWith("middle income")).reduce((a, b) => (b.n > a.n ? b : a), all[0]);
    return {
      title: "Ten typing mistakes",
      text: [
        `Ten incomes came in with an extra zero, and K-means spent a whole group on ${small.n} of them.`,
        s.k === BEST ? `To make room, it joined two real groups: ${num(joined.n)} people, most earning ${range(joined.incomes, thousands)}.` : "Plot the ages and incomes before grouping anyone. A mistake like this shows straight away.",
      ],
    };
  }
  if (fault === "chance")
    return {
      title: "It always finds groups",
      text: [
        "These customers are spread evenly, but K-means still cuts them into neat groups.",
        `So I shuffle the incomes and run it again. Real groups lose something when shuffled: the first set falls from ${pct(fitted(0, true)[BEST - 1].explained, 0)} to ${pct(byChance(0)[BEST - 1].explained, 0)}.`,
      ],
    };
  if (s.k > best) {
    const pair = all.flatMap((g, i) => all.slice(i + 1).flatMap((x, j) => (nameOf(x) === nameOf(g) ? [[i, i + 1 + j]] : [])))[0];
    if (pair) {
      const [a, b] = pair;
      const [one, two] = pair.map((i) => `$${num(all[i].spend)}`);
      return {
        title: "Two groups, one description",
        text: [`Groups ${a + 1} and ${b + 1} would both be called “${nameOf(all[a])}”. ${one === two ? `Both spend ${one} a week.` : `They spend ${one} and ${two} a week.`}`, "If the words can’t tell them apart, a campaign can’t either."],
      };
    }
  }
  if (s.k < best) {
    const wide = all.reduce((a, b) => (b.incomes[1] - b.incomes[0] > a.incomes[1] - a.incomes[0] ? b : a));
    return { title: "Still too mixed", text: [`Most of group ${all.indexOf(wide) + 1} are ${range(wide.ages, years)}, and earn ${range(wide.incomes, thousands)} a year. One message won’t suit them all.`] };
  }
  const i = redOf(s);
  if (i < 0) return { title: `${s.k} groups`, text: ["Press a group to read it in plain English."] };
  const g = all[i];
  return {
    title: nameOf(g),
    text: [
      `Group ${i + 1} is ${num(g.n)} customers. Most are ${range(g.ages, years)} and earn ${range(g.incomes, thousands)} a year.`,
      `They are ${pct(g.size, 0)} of customers and ${pct(g.money, 0)} of the spending, at $${num(g.spend)} a week each. The grouping never saw what anyone spends.`,
    ],
  };
}

function options(s: State): string {
  const { all } = listOf(s);
  const red = redOf(s);
  return `<label data-k="pick">Group <select data-bind="pick"><option value="-1"${red < 0 ? " selected" : ""}>None</option>${all.map((g, i) => `<option value="${i === red ? s.pick : g.heart}"${i === red ? " selected" : ""}>${i + 1}. ${nameOf(g)}</option>`).join("")}</select></label>`;
}

function table(s: State): string {
  const { all } = listOf(s);
  const red = redOf(s);
  return (
    `<thead><tr><th scope="col">Group</th><th scope="col" class="n">Customers</th><th scope="col">Most are aged</th><th scope="col">Most earn</th><th scope="col" class="n">Weekly spend</th><th scope="col" class="n">Share of spending</th></tr></thead><tbody>` +
    `${all.map((g, i) => `<tr${i === red ? ' class="on"' : ""}><th scope="row">${i + 1}. ${esc(nameOf(g))}</th><td class="n">${num(g.n)}</td><td>${range(g.ages, years)}</td><td>${range(g.incomes, thousands)}</td><td class="n">$${num(g.spend)}</td><td class="n">${pct(g.money, 0)}</td></tr>`).join("")}</tbody>`
  );
}

const KEY = '<span><i class="k-one"></i>One customer</span><span><i class="k-l"></i>The cut between two groups</span>';
const plain = { which: 0 as Which, raw: 0, k: BEST };

export const demo: Demo<State> = {
  id: "segments",
  initial,
  data: "2,000 made-up customers of a made-up shop, each with an age, an income and a weekly spend.",
  tableName: "Every group in plain English",
  view(s, size) {
    const fault = faultOf(s);
    return { say: say(s, fault), work: work(s, fault), tape: tape(s, size), sheet: chart(s.which, !s.raw, s.k, redOf(s), size), key: KEY, opts: options(s), table: table(s), ...words(s, fault) };
  },
  pull: (_s, _handle, value) => ({ k: Math.min(MOST, Math.max(1, Math.round(value))) }),
  steps: [
    {
      title: "One scale first",
      set: { k: 1, pick: -1, chip: "share" },
      text: () => {
        const { unit } = worked(0, true);
        return `A year and a dollar aren’t the same size, so each is measured by how far customers usually are from the average. Here, ${Math.round(unit[0])} years count the same as ${thousands(unit[1])}.`;
      },
    },
    {
      title: "Add a group where it helps most",
      set: { k: 3, pick: -1, chip: "share" },
      text: (s) => `Each new group starts at the customer who would cut the distances most. There is no luck in it, so I get the same ${s.k} groups every time.`,
    },
    {
      title: "Stop when it stops paying",
      set: { k: BEST, pick: -1, chip: "adds" },
      text: () => {
        const fits = fitted(0, true);
        return `The ${nth(BEST)} group explains ${points(adds(fits, BEST))} more. The ${nth(BEST + 1)} adds only ${points(adds(fits, BEST + 1))}, so I stop at ${BEST}.`;
      },
    },
    {
      title: "What one too many looks like",
      set: { k: BEST + 1, pick: -1, chip: "adds" },
      text: (s) => {
        const [first, second] = words(s, "").text;
        return `${first} ${second}`;
      },
    },
    {
      title: "Now say it in plain English",
      set: { k: BEST, chip: "groups" },
      text: () => `${nameOf(top)}: ${pct(top.size, 0)} of customers, and ${pct(top.money, 0)} of the spending. I grouped them by age and income only, so the gap in spending is a good sign that the groups mean something.`,
    },
  ],
  breaks: [
    { id: "scale", label: "Forget to scale", set: { raw: 1, chip: "age" } },
    { id: "zero", label: "Type an extra zero", set: { which: 1, pick: -1, chip: "tiny" } },
    { id: "even", label: "No groups at all", set: { which: 2, k: stopAt(fitted(2, true)), pick: -1, chip: "chance" } },
  ],
  questions: [
    { q: "Why 5 points?", a: `It’s a judgement, so I check how much it matters. Any line from ${lines(fitted(0, true)).join(" to ")} points stops at the same ${BEST} groups.`, set: { ...plain, chip: "groups" } },
    { q: "How do you know the groups are real?", a: `K-means draws groups even where there are none. So I shuffle the incomes and run it again: ${BEST} groups explain ${pct(fitted(0, true)[BEST - 1].explained, 0)} here, and ${pct(byChance(0)[BEST - 1].explained, 0)} shuffled.`, set: { ...plain, chip: "share" } },
    { q: "Would you get the same groups next month?", a: `I split the customers in half at random, 20 times, and grouped each half on its own. Every half stopped at ${BEST} groups, and at least 97% of customers landed in the same one both ways.`, set: { ...plain, chip: "groups" } },
    { q: "Where does it fall short?", a: "Age and income say who someone is, not what they want. I’d add what they buy before sending an offer, and hold some customers back, to see whether the offer changed anything.", set: { ...plain, chip: "groups" } },
  ],
};
