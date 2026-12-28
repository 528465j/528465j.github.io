import { chip, count, esc, mark, num, patch } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { ADDED, CHECKS, HIGH, LINE, LOW, PLANTED, RUNS, SLIDE, above, at, of, pullTo, slot, split, type Cause, type Found, type Run, type RunName } from "./model.ts";

export interface State extends BaseState {
  /** The materiality line, in dollars. */
  line: number;
  run: RunName;
  /** The mistake whose evidence is open. */
  open: string;
}

const initial: State = { step: 0, chip: "over", ask: 0, line: LINE, run: "asis", open: "" };

/** The guided steps bring in the line only at step 4. */
const lined = (s: State): boolean => s.step === 0 || s.step > 3;

export const money = (n: number): string => `$${num(n)}`;
const first = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const list = (parts: string[]): string => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`);

/** $95,000, 2 × $1,850 and 3 × $1,200 */
function amounts(found: Found[]): string {
  const sizes = [...new Set(found.map((x) => x.value))].sort((a, b) => b - a);
  return list(sizes.map((v) => [found.filter((x) => x.value === v).length, v]).map(([n, v]) => (n > 1 ? `${n}\u00a0×\u00a0${money(v)}` : money(v))));
}

function tally(found: Found[]): string {
  return Object.entries(CHECKS)
    .map(([id, name]) => [name, found.filter((x) => x.check === id).length] as const)
    .filter(([, n]) => n)
    .map(([name, n]) => `${name} ${n}`)
    .join(", ");
}

function say(s: State, run: Run): string {
  if (s.step === 1) return `Take two ledgers that should agree, and plant ${mark(`${PLANTED.length} errors`)} in them.`;
  const all = run.found.length;
  const start = `Report every difference between the two ledgers, ${chip("n", `${all} in all`, s.chip)}.`;
  if (!lined(s)) return start;
  const up = split(run, s.line).above.length;
  const line = chip("line", money(s.line), s.chip);
  if (!up) return `${start} ${chip("over", "None", s.chip)} is above ${line}, so none is material.`;
  if (up === all) return `${start} ${chip("over", `All ${all}`, s.chip)} are above ${line}, so all are material.`;
  return `${start} Call the ${chip("over", String(up), s.chip)} above ${line} material.`;
}

function work(s: State, run: Run): string {
  if (s.step === 1) return `<span data-k="w">${run.ledger} lines in the general ledger and ${run.received - run.ledger} balances in the trial balance: ${run.received} rows in all.</span>`;
  if (s.chip === "line" && lined(s))
    return (
      `<label data-k="line">The line, in dollars <input type="number" data-bind="line" min="0" max="${HIGH}" step="100" value="${s.line}"></label>` +
      `<span data-k="w">A difference counts as material when it is larger than this. It is a setting for each client.</span>`
    );
  if (s.chip === "n" || !lined(s)) return `<span data-k="w">By check: ${tally(run.found)}.</span>`;
  const sides = split(run, s.line);
  const up = sides.above.length ? `Above the line: ${amounts(sides.above)}.` : "";
  const down = sides.below.length ? `Below the line, and still reported: ${amounts(sides.below)}.` : "";
  return `<span data-k="w">${[up, down].filter(Boolean).join(" ")}</span>`;
}

const TICKS: Tick[] = [];
for (const unit of [100, 1000, 10_000, 100_000])
  for (let half = 2; half < 20; half++) {
    const v = (half * unit) / 2;
    if (v > HIGH) break;
    const whole = half / 2;
    if (whole === 1) TICKS.push({ at: at(v), size: "l", label: money(v), brief: v < 1000 ? money(v) : `$${v / 1000}k` });
    else if (whole === 2 || whole === 5) TICKS.push({ at: at(v), size: "m", label: v < HIGH ? money(v) : undefined });
    else TICKS.push({ at: at(v), size: "s", thin: !Number.isInteger(whole) || whole > 5 });
  }

/** One bead for each difference, in a heap over its size. Filled means above the line. */
function heaps(s: State, run: Run, width: number): { html: string; lift: number } {
  const small = width < 620;
  const [bead, gap, type] = small ? [14, 2, 14] : [20, 3, 17];
  const boxes: [number, number, number, number][] = [];
  let html = "";
  let top = 0;
  const heap = [...new Set(run.found.map((x) => x.value))].sort((a, b) => a - b).map((v) => ({ v, x: at(v) * width, n: run.found.filter((f) => f.value === v).length }));
  for (const h of heap) boxes.push([h.x - bead / 2, h.x + bead / 2, 0, h.n * (bead + gap)]);
  if (lined(s)) boxes.push([at(s.line) * width - 2, at(s.line) * width + 2, 0, Infinity]);
  for (const h of heap) {
    const text = money(h.v);
    const half = (text.length * type * 0.57) / 2;
    const over = h.n * (bead + gap);
    // Two amounts can sit close together. Slide a label aside, or up one line, until nothing touches it.
    // With no free place it is left out: the working above and the list below both give the amount.
    let label = "";
    top = Math.max(top, over);
    search: for (let rise = 0; rise < 2; rise++)
      for (const slide of [0, 8, -8, 16, -16, 24, -24]) {
        const up = over + rise * (type + 3);
        const box: [number, number, number, number] = [h.x + slide - half, h.x + slide + half, up, up + type + 3];
        if (box[0] < -8 || box[1] > width + 8) continue;
        if (boxes.some((b) => box[0] < b[1] + 3 && box[1] > b[0] - 3 && box[2] < b[3] && box[3] > b[2])) continue;
        label = `<b style="--up:${up}px;--dx:${slide}px">${text}</b>`;
        top = Math.max(top, box[3]);
        boxes.push(box);
        break search;
      }
    const on = !lined(s) || h.v > s.line;
    html += `<span class="heap${small ? " heap--s" : ""}${on ? " heap--on" : ""}" data-k="h${h.v}" style="--at:${at(h.v).toFixed(4)}">`;
    for (let i = 0; i < h.n; i++) html += `<i style="--lane:${i}"></i>`;
    html += `${label}</span>`;
  }
  return { html, lift: top + 8 };
}

function tape(s: State, run: Run, size: Size): Tape {
  const { html, lift } = heaps(s, run, size.track);
  return {
    ticks: TICKS,
    pins: s.step === 1 ? "" : html,
    lift,
    handles: lined(s) ? [{ key: "line", at: at(s.line), flag: `Material above ${money(s.line)}`, name: "The materiality line", value: slot(s.line), min: 0, max: SLIDE }] : [],
  };
}

/** "Duplicates (2), ledger to trial balance (2)" */
function caught(found: Found[], aside: boolean): string {
  const checks = Object.entries(CHECKS).flatMap(([id, name]) => {
    const n = found.filter((x) => x.check === id).length;
    return n ? [n > 1 ? `${name} (${n})` : name] : [];
  });
  return first([...(aside ? ["row set aside"] : []), ...checks].join(", "));
}

const causes = (s: State): Cause[] => (ADDED[s.run] ? [ADDED[s.run]!, ...PLANTED] : PLANTED);

function status(found: Found[], line: number): string {
  if (!found.length) return "<b>Not found</b>";
  const n = found.filter((x) => above(x, line)).length;
  if (n === found.length) return "<b>Material</b>";
  return n ? `<b>${n} of ${found.length} material</b>` : '<span class="quiet">Below the line</span>';
}

function sheet(s: State, run: Run): string {
  const plan = s.step === 1;
  const heads = plan ? ["What was planted", "Where", "Size"] : ["What went wrong", "Which checks caught it", "Size", ...(lined(s) ? ["Status"] : [])];
  const rows = causes(s)
    .map((c) => {
      const found = of(run, c.id);
      const aside = c.id === "garble" ? run.setAside : [];
      const open = !plan && s.open === c.id;
      const name = plan ? `<span class="crit">${c.name}</span>` : `<button type="button" class="crit" data-set="${patch({ open: open ? "" : c.id })}" aria-expanded="${open}">${c.name}</button>`;
      const size = money(c.missed ?? Math.max(...found.map((x) => x.value)));
      const how = plan ? c.where : found.length ? caught(found, aside.length > 0) : "None. The two still agree";
      const row =
        `<tr role="row" data-k="r${c.id}" class="${open ? "on" : ""}${ADDED[s.run]?.id === c.id ? " new" : ""}"><th role="rowheader" scope="row">${name}</th>` +
        `<td role="cell" data-p="Checks">${how}</td><td role="cell" data-p="Size" class="n">${size}</td>${lined(s) ? `<td role="cell" data-p="Status">${status(found, s.line)}</td>` : ""}</tr>`;
      if (!open) return row;
      const words = [
        ...aside.map((t) => `<li><b>Row set aside.</b> ${esc(t)}</li>`),
        ...found.map((x) => `<li><b>${first(CHECKS[x.check])}.</b> ${esc(first(x.says))}</li>`),
        ...(found.length ? [] : ["<li>Vergence wrote nothing about this one, because the two ledgers agree.</li>"]),
      ];
      return `${row}<tr role="row" data-k="w${c.id}" class="says"><td role="cell" colspan="${heads.length}"><ul>${words.join("")}</ul></td></tr>`;
    })
    .join("");
  const head = heads.map((h) => `<th role="columnheader" scope="col"${h === "Size" ? ' class="n"' : ""}>${h}</th>`).join("");
  return `<table class="finds${plan ? " finds--plan" : ""}" role="table" data-k="finds"><thead role="rowgroup"><tr role="row">${head}</tr></thead><tbody role="rowgroup">${rows}</tbody></table>`;
}

function key(s: State, run: Run): string {
  if (s.step === 1) return "<span>Account 1500 has a balance in the trial balance and no lines at all in the ledger.</span>";
  return of(run, s.open).length ? "<span>Those are Vergence’s own words, as it wrote them.</span>" : '<span class="screen-only">Press a row to read what Vergence wrote about it.</span>';
}

function words(s: State, run: Run): { title: string; text: string[] } {
  const extra = run.found.length - RUNS.asis.found.length;
  if (s.run === "journal")
    return {
      title: "It still balances",
      text: ["Journal J-1010 is in the ledger twice. Its debits still equal its credits, so the journal check sees nothing wrong.", `Two other checks catch it: ${count(extra, "new difference")} of $30,000 each.`],
    };
  if (s.run === "garble")
    return {
      title: "Set aside, not guessed",
      text: [
        `22O00.00 has a letter O in it, so it can’t be read as money. ${count(run.received, "row")} came in: ${run.accepted} were accepted and ${run.aside} was set aside with its reason.`,
        `Without that row, its journal and its account are each out by $22,000.`,
      ],
    };
  if (s.run === "both")
    return {
      title: "Vergence can’t see this one",
      text: ["The same $44,000 sale is missing from both ledgers, so they still agree. A reconciliation compares two records, and can’t find a mistake they share.", "Finding it takes a third source, such as the invoices."],
    };
  return {
    title: `${PLANTED.length} errors, ${run.found.length} differences`,
    text: ["One copied line sets off three checks. Deleting the copy would have silenced all three, so nothing is ever deleted.", "Move the line and the same differences are still reported. Only their status changes."],
  };
}

export const demo: Demo<State> = {
  id: "vergence",
  initial,
  label: "Synthetic data.",
  data: "One made-up company, with five errors planted on purpose. The differences, and the words about them, are output from the public code.",
  view(s, size) {
    const run = RUNS[s.run];
    return { say: say(s, run), work: work(s, run), tape: tape(s, run, size), sheet: sheet(s, run), key: key(s, run), ...words(s, run) };
  },
  pull: (s, _handle, value) => ({ line: pullTo(s.line, Math.round(value)), chip: s.chip === "n" ? "over" : s.chip }),
  steps: [
    {
      title: "Two ledgers that should agree",
      set: {},
      text: () => "A general ledger and the trial balance that sums it up, for one made-up company over one year. The errors are planted, so the right answer is known before the code runs.",
    },
    {
      title: "Find every gap, and size it",
      set: { chip: "n" },
      text: (s) => `${PLANTED.length} errors show up as ${RUNS[s.run].found.length} differences, because each check reports what it sees. Nothing is merged, netted off or fixed.`,
    },
    {
      title: "One mistake, three alarms",
      set: { chip: "n", open: "D2" },
      text: () => "One line was copied, and three checks noticed. Deleting the copy would silence all three, so Vergence reports it and leaves it where it is.",
    },
    {
      title: "Draw the line",
      set: { line: 50_000 },
      text: (s) => {
        const { above: up, below } = split(RUNS[s.run], s.line);
        return `At ${money(s.line)}, only ${count(up.length, "difference")} is material. The other ${below.length} are still on the list, with a size and a reason.`;
      },
    },
    {
      title: "Try a mistake that balances",
      set: { run: "journal" },
      text: () => "Copy a whole journal and its debits still equal its credits, so the journal check stays quiet. The duplicate check and the trial balance both catch it.",
    },
  ],
  breaks: [
    { id: "journal", label: "Copy a whole journal", set: { run: "journal" } },
    { id: "garble", label: "Garble an amount", set: { run: "garble" } },
    { id: "both", label: "Same mistake in both", set: { run: "both" } },
  ],
  questions: [
    { q: "Who sets the line?", a: "The people who own the judgement. It sits in a settings file for each client, not in the code.", set: { chip: "line", run: "asis", line: LINE, open: "" } },
    { q: "Where does a language model fit?", a: "In one place: proposing what a column means, after an exact match and a synonym match have both failed. A person approves it. Everything after that is arithmetic." },
    { q: "Why is money never a floating-point number?", a: "Rounding in binary makes sub-cent differences that look exactly like real ones. Every amount here is an exact decimal.", set: { chip: "over", run: "asis", line: LOW, open: "" } },
    {
      q: "What would you change first?",
      a: "The approval step. Once a person approves one column for a provider, later proposals above the confidence mark go through without waiting. That favours speed over control.",
    },
  ],
};
