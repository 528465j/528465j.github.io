import { chip, count, num } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { TOTAL, at, bars, draft, read, table, type Line } from "./chart.ts";
import { BEST, EARLIER, LAST, LEAST, MOST, NOW, WRITTEN, claimsFor, counted, figures, room, type Result } from "./model.ts";

export interface State extends BaseState {
  /** Volunteers on record. */
  v: number;
  /** Nobody recorded the count (1). */
  lost: 0 | 1;
  /** Every claim is checked (1), or none is. */
  check: 0 | 1;
  /** No room to round (1). */
  exact: 0 | 1;
}

const start = { v: WRITTEN, lost: 0 as const, check: 1 as const, exact: 0 as const };
const initial: State = { step: 0, chip: "v", ask: 0, ...start };

/** The count on record, or nothing if it was lost. */
export const people = (s: State): number | null => (s.lost ? null : s.v);
const lineIds = (lines: Line[], result: Result): number[] => lines.filter((l) => l.result === result).map((l) => l.claim.line);
/** “line 3”, “lines 2, 3 and 6” */
const named = (list: number[]): string => (list.length === 1 ? `line ${list[0]}` : `lines ${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);
const big = (text: string): string => text[0].toUpperCase() + text.slice(1);
const are = (n: number): string => (n === 1 ? "is" : "are");

function say(s: State, lines: Line[]): string {
  const [stays, fixed, cut] = (["stays", "fixed", "cut"] as const).map((r) => lineIds(lines, r).length);
  const from = `With ${chip("v", s.lost ? "no count" : count(s.v, "volunteer"), s.chip)}`;
  const [f, c] = [chip("fixed", fixed ? String(fixed) : "None", s.chip), chip("cut", String(cut), s.chip)];
  if (!s.check) return `${from} and no check, all ${chip("stays", `${TOTAL} claims`, s.chip)} go out, ${chip("fixed", fixed ? String(fixed) : "none", s.chip)} wrong and ${c} unproved.`;
  return `${from} on record, ${chip("stays", `${stays} of ${TOTAL}`, s.chip)} claims ${stays === 1 ? "stays" : "stay"}. ${f} ${are(fixed)} fixed and ${c} ${are(cut)} cut.`;
}

function proof(s: State, line: number): string {
  const n = people(s);
  if (line === 7) return `Line 7: the record says ${num(NOW.kilograms)} kilograms. This claim doesn’t depend on the volunteers.`;
  if (line === 8) return "Line 8: nothing on record mentions an award, so no count can save it.";
  const claim = claimsFor(s.exact)[line - 1];
  const [least, most] = room(claim)!;
  const holds = `it holds ${least === most ? `at ${least} only` : most === MOST ? `from ${least} up` : `from ${least} to ${most}`}`;
  if (n === null) return `Line ${line}: there is no count to work it out from. With one, ${holds}.`;
  const known = figures(n);
  const each = (key: string): string => known.get(key)!.toFixed(1);
  const allows = (words: string, room: string, exactly: string): string => `“${words}” ${s.exact ? `has to be exactly ${exactly}` : `allows ${room}`}, so ${holds}.`;
  if (line === 1) return `Line 1: “more than 40” holds from ${least} volunteers up. The record says ${n}.`;
  if (line === 2) {
    const grew = known.get("percent more than last year")!;
    const change = +Math.abs(grew).toFixed(1);
    return `Line 2: ${n} is ${change ? `${change}% ${grew > 0 ? "more" : "fewer"} than` : "the same as"} last year’s ${LAST.volunteers}. ${allows("15%", "14.5 to 15.5", "15")}`;
  }
  if (line === 3) return `Line 3: the best year before was ${BEST.year}, with ${BEST.volunteers}. “Biggest yet” holds from ${least} up.`;
  if (line === 4) return `Line 4: ${n} volunteers for ${NOW.beds} beds is ${each("volunteers for each bed")} each. ${allows("About two", "1.5 to 2.5", "2")}`;
  if (line === 5) return `Line 5: ${num(NOW.hours)} hours from ${n} volunteers is ${each("hours each")} each. ${allows("About 40", "35 to 45", "40")}`;
  return `Line 6: ${NOW.new_volunteers} of ${n} is ${each("percent new")}%. ${allows("Almost half", "45% to 50%", "50%")}`;
}

function work(s: State, lines: Line[]): string {
  const line = (words: string): string => `<span data-k="w">${words}</span>`;
  if (/^c\d$/.test(s.chip)) return line(proof(s, +s.chip[1]));
  const list = lineIds(lines, s.chip as Result);
  if (s.chip === "stays") return line(!s.check ? "Nothing was checked, so a wrong line looks the same as a right one." : `${big(named(list))}. ${list.length === 1 ? "Its figure is" : "Each figure is"} inside the range its words allow.`);
  if (s.chip === "fixed") return line(list.length ? `${big(named(list))}. The record says something else, ${s.check ? "so the right figure goes in" : "and nobody looked"}.` : "No claim disagrees with its record.");
  if (s.chip === "cut") return line(`${big(named(list))}. There is no record to prove ${list.length === 1 ? "it" : "them"}.`);
  if (s.lost) return line("Nobody wrote the count down. Pull the tape to record one again.");
  return line(s.v === WRITTEN ? "The draft was written from this count. Change it, and every claim is checked again." : `The draft was written when the count was ${WRITTEN}. Every claim has been checked again.`);
}

const ticks: Tick[] = Array.from({ length: MOST - LEAST + 1 }, (_, i) => LEAST + i).map((n) => (n % 10 === 0 ? { at: at(n), size: "l", label: String(n) } : { at: at(n), size: n % 5 === 0 ? "m" : "s" }));

function tape(s: State, size: Size): Tape {
  const rows = claimsFor(s.exact).filter(counted).length;
  const row = size.present ? (size.track > 1700 ? 21 : 15) : 18;
  return {
    ticks,
    lift: rows * row + 6,
    pins: s.check ? bars(people(s), s.exact, s.chip, size.track, row) : `<div class="rooms" data-k="rooms"><span class="room__what" data-k="what" style="bottom:12px">With no check, nothing shows which claims hold</span></div>`,
    handles: [{ key: "v", at: at(s.v), flag: s.lost ? "No count" : count(s.v, "volunteer"), name: "Volunteers on record", value: s.v, min: LEAST, max: MOST }],
  };
}

function words(s: State, lines: Line[]): { title: string; text: string[] } {
  const [fixed, cut] = [lineIds(lines, "fixed"), lineIds(lines, "cut")];
  if (!s.check)
    return {
      title: "It all goes out",
      text: [`${fixed.length ? `${big(named(fixed))} ${are(fixed.length)} wrong, and nothing` : "Nothing"} proves ${named(cut)}. But the draft reads well, so nobody stops it.`, "So the check comes before the page is made."],
    };
  if (s.lost) return { title: "No record, no claim", text: ["Six lines need the volunteer count. Without it nothing proves them, so they’re all cut, even the ones that were true.", "That leaves a gap for a person to fill. A guess would hide it."] };
  if (s.exact) return { title: "Too strict", text: [`With no room to round, “about two people” holds at ${room(claimsFor(1)[3])![0]} volunteers and nowhere else. Fair lines get sent back, and each extra round costs time and money.`, "So each claim carries the range its words allow."] };
  if (s.v === WRITTEN) return { title: "Two lines don’t make it", text: [`Line 3 is wrong. The record has the right answer, so the line can be fixed.`, "Line 8 might be true, but nothing proves it. So it’s cut."] };
  return { title: "The record moved", text: [`The draft was written for ${WRITTEN}. At ${s.v}, ${named(fixed)} ${fixed.length === 1 ? "doesn’t match its record" : "don’t match their records"}, so ${fixed.length === 1 ? "it gets" : "each gets"} a new figure.`, "Nobody had to reread the report to find them."] };
}

const pick = (name: string, value: number, list: [number, string][]): string => `<select data-bind="${name}">${list.map(([v, label]) => `<option value="${v}"${v === value ? " selected" : ""}>${label}</option>`).join("")}</select>`;
const options = (s: State): string =>
  `<label data-k="check">Check ${pick("check", s.check, [[1, "every claim"], [0, "nothing"]])}</label>` +
  `<label data-k="exact">Allow ${pick("exact", s.exact, [[0, "what the words mean"], [1, "exact figures only"]])}</label>` +
  `<label data-k="lost">Volunteer count ${pick("lost", s.lost, [[0, "on record"], [1, "missing"]])}</label>`;

export const demo: Demo<State> = {
  id: "agents",
  initial,
  data: "A made-up community garden, its records and its yearly report. No language model runs here: the draft and its fixes were written in advance.",
  tableName: "Every claim, and the garden’s records",
  view(s, size) {
    const lines = read(people(s), s.exact);
    return {
      say: say(s, lines),
      work: work(s, lines),
      tape: tape(s, size),
      sheet: draft(lines, !!s.check, s.chip),
      opts: options(s),
      table: table(lines, people(s), [...EARLIER, { ...NOW, volunteers: people(s) }]),
      ...words(s, lines),
    };
  },
  pull: (_s, _handle, v) => ({ v, lost: 0 }),
  steps: [
    {
      title: "It reads well, but should it go out?",
      set: { ...start, check: 0, chip: "stays" },
      text: () => "Say a model drafted this report for a community garden. Every line sounds right. But one is wrong, one can’t be proved, and reading it won’t tell you which.",
    },
    {
      title: "Check each claim against a record",
      set: { ...start, chip: "fixed" },
      text: (s) => `So every claim is compared with the garden’s records. ${lineIds(read(people(s), 0), "stays").length === 6 ? "Six" : "Some"} match. Line 3 doesn’t: the biggest year was ${BEST.year}, with ${BEST.volunteers}. The record has the right answer, so the line can be fixed.`,
    },
    {
      title: "No record, no claim",
      set: { ...start, chip: "c8" },
      text: () => "Line 8 is different. Nothing on record mentions an award. It might be true, but nothing proves it, so it’s cut. That rule has no exceptions.",
    },
    {
      title: "Words allow a range",
      set: { ...start, chip: "c5" },
      text: () => {
        const [least, most] = room(claimsFor(0)[4])!;
        return `Each bar above the tape covers the counts that keep a claim true. “About 40 hours” holds from ${least} volunteers to ${most}. “15% more” holds at ${room(claimsFor(0)[1])![0]} only.`;
      },
    },
    {
      title: "Now change the record",
      set: { ...start, v: 38, chip: "fixed" },
      text: (s) => `Say the count was wrong, and it was really ${s.v}. ${["No", "One", "Two", "Three", "Four", "Five"][lineIds(read(s.v, 0), "fixed").length - 1]} more lines stop being true, and each gets its new figure. Nobody has to reread the report to find them.`,
    },
  ],
  breaks: [
    { id: "lose", label: "Lose the count", set: { lost: 1, chip: "cut" } },
    { id: "skip", label: "Skip the check", set: { check: 0, chip: "fixed" } },
    { id: "exact", label: "Allow no rounding", set: { exact: 1, chip: "fixed" } },
  ],
  questions: [
    { q: "Could the writer check its own work?", a: "Not on its own. A model can miss its own mistake. Here the check is plain code against the records, so the same draft always gets the same answer.", set: { ...start, check: 0, chip: "fixed" } },
    { q: "What if a claim has no number?", a: "“A wonderful year” can’t be checked, so nothing backs it. I’d cut it or ask a person. It’s better to tell the writer to make claims that a record can prove.", set: { ...start, chip: "c8" } },
    { q: "When does it stop revising?", a: "When the audit score stops improving. A wrong figure can be fixed in another round. A missing record can’t, so more rounds would only cost more.", set: { ...start, lost: 1, chip: "cut" } },
    { q: "How did 37 hours become under 8?", a: "Rows run in parallel, research is cached, revision stops early, and lighter models do the small jobs. The same changes halved the estimated cost of a row.", set: { ...start, chip: "v" } },
  ],
};
