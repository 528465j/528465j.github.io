// The second part of the page: every difference in the two ledgers, and a line to move through them.
import { chip, count, esc, mark, patch, tie } from "../lib/html.ts";
import { guide } from "../lib/side.ts";
import type { Demo } from "../lib/types.ts";
import type { State } from "./demo.ts";
import { ADDED, CHECKS, HIGH, LINE, PLANTED, RUNS, SLIDE, above, at, of, slot, split, type Cause, type Found, type Run, type RunName } from "./model.ts";
import { SCENES, money } from "./run.ts";

/** Which of this part's own steps is open. None of them, or one of the first part's, is 0 or less. */
export const own = (s: State): number => s.step - SCENES.length;
/** The guided steps bring in the line only at the fourth. */
const lined = (s: State): boolean => own(s) < 1 || own(s) > 3;
const planning = (s: State): boolean => own(s) === 1;

const first = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const list = (parts: string[]): string => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`);

/** $95,000, 2 × $1,850 and 3 × $1,200 */
function amounts(found: Found[]): string {
  const sizes = [...new Set(found.map((x) => x.value))].sort((a, b) => b - a);
  return list(sizes.map((v) => times(found.filter((x) => x.value === v).length, v)));
}
const times = (n: number, v: number): string => (n > 1 ? `${n}\u00a0×\u00a0${money(v)}` : money(v));

function tally(found: Found[]): string {
  return Object.entries(CHECKS)
    .map(([id, name]) => [name, found.filter((x) => x.check === id).length] as const)
    .filter(([, n]) => n)
    .map(([name, n]) => `${name} ${n}`)
    .join(", ");
}

function say(s: State, run: Run): string {
  if (planning(s)) return `Take two ledgers that should agree, and plant ${mark(`${PLANTED.length} errors`)} in them.`;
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
  if (planning(s)) return `<span data-k="w">${run.ledger} lines in the general ledger and ${run.received - run.ledger} balances in the trial balance: ${run.received} rows in all.</span>`;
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

/** "Duplicates (2), ledger to trial balance (2)" */
function caught(found: Found[], aside: boolean): string {
  const checks = Object.entries(CHECKS).flatMap(([id, name]) => {
    const n = found.filter((x) => x.check === id).length;
    return n ? [n > 1 ? `${name} (${n})` : name] : [];
  });
  return first([...(aside ? ["row set aside"] : []), ...checks].join(", "));
}

const causes = (s: State): Cause[] => (ADDED[s.run] ? [ADDED[s.run]!, ...PLANTED] : PLANTED);

/** The differences one mistake set off, as dots on the scale of dollars. Filled means above the line. */
function sizes(s: State, c: Cause, found: Found[]): string {
  const v = c.missed ?? Math.max(...found.map((x) => x.value));
  const up = !!found.length && (!lined(s) || found[0].value > s.line);
  const place = at(v);
  const dots = planning(s) || !found.length ? `<i class="${found.length ? "on" : "none"}"></i>` : found.map(() => `<i class="${up ? "on" : ""}"></i>`).join("");
  const text = planning(s) || !found.length ? money(v) : times(found.length, v);
  const state = !lined(s) || planning(s) ? "" : !found.length ? "Not found" : up ? "Material" : "Below the line";
  // Near the right end the amount goes on the left of its dots
  return `<span class="spots${place > 0.6 ? " spots--end" : ""}" style="--at:${place.toFixed(4)}"><span class="spots__dots" aria-hidden="true">${dots}</span><b>${text}</b></span>${state ? `<span class="${found.length ? "sr" : "spots__none"}">${state}</span>` : ""}`;
}

const SCALE = [100, 1000, 10_000, 100_000];

function sheet(s: State, run: Run): string {
  const plan = planning(s);
  const heads = plan ? ["What was planted", "Where", "Size"] : ["What went wrong", "Which checks caught it", "Size"];
  const line = lined(s) ? ` style="--line:${at(s.line).toFixed(4)}"` : "";
  const rows = causes(s)
    .map((c) => {
      const found = of(run, c.id);
      const aside = c.id === "garble" ? run.setAside : [];
      const open = !plan && s.open === c.id;
      const name = plan ? `<span class="crit">${c.name}</span>` : `<button type="button" class="crit" data-set="${patch({ open: open ? "" : c.id })}" aria-expanded="${open}">${c.name}</button>`;
      const how = plan ? c.where : found.length ? caught(found, aside.length > 0) : "None. The two still agree";
      const row =
        `<tr role="row" data-k="r${c.id}" class="${open ? "on" : ""}${ADDED[s.run]?.id === c.id ? " new" : ""}"><th role="rowheader" scope="row">${name}</th>` +
        `<td role="cell" data-p="Checks">${how}</td><td role="cell" data-p="Size" class="sizes${line ? " sizes--lined" : ""}">${sizes(s, c, found)}</td></tr>`;
      if (!open) return row;
      const words = [
        ...aside.map((t) => `<li><b>Row set aside.</b> ${esc(t)}</li>`),
        ...found.map((x) => `<li><b>${first(CHECKS[x.check])}.</b> ${esc(first(x.says))}</li>`),
        ...(found.length ? [] : ["<li>Vergence wrote nothing about this one, because the two ledgers agree.</li>"]),
      ];
      return `${row}<tr role="row" data-k="w${c.id}" class="says"><td role="cell" colspan="${heads.length}"><ul>${words.join("")}</ul></td></tr>`;
    })
    .join("");
  const head = heads.map((h, i) => `<th role="columnheader" scope="col">${i === 2 ? `<span class="sr">${h}</span>` : h}</th>`).join("");
  const scale = SCALE.map((v) => `<span style="--at:${at(v).toFixed(4)}">${money(v)}</span>`).join("");
  const handle = lined(s)
    ? `<input type="range" data-k="in" data-pull="line" min="0" max="${SLIDE}" step="1" value="${slot(s.line)}" aria-label="The materiality line" aria-valuetext="Material above ${money(s.line)}">` +
      `<span class="dollars__flag" data-k="flag" style="--at:${at(s.line).toFixed(4)}">Material above ${money(s.line)}</span>`
    : "";
  return (
    `<div class="ledge${lined(s) ? " ledge--lined" : ""}" data-k="ledge"${line}><div class="dollars" data-k="dollars"><p class="dollars__scale" data-k="scale" aria-hidden="true">${scale}</p>${handle}</div>` +
    `<table class="finds" role="table" data-k="finds"><thead role="rowgroup"><tr role="row">${head}</tr></thead><tbody role="rowgroup">${rows}</tbody></table></div>`
  );
}

function key(s: State, run: Run): string {
  if (planning(s)) return "<span>Account 1500 has a balance in the trial balance and no lines at all in the ledger.</span>";
  const dots = lined(s) ? `<span><i></i>Material</span><span><i class="n"></i>Below the line, and still reported</span>` : "";
  return dots + (of(run, s.open).length ? "<span>Those are Vergence’s own words, as it wrote them.</span>" : '<span class="screen-only needs-js">Press a row to read what Vergence wrote about it.</span>');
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

const BREAKS: [RunName, string][] = [
  ["journal", "Copy a whole journal"],
  ["garble", "Garble an amount"],
  ["both", "Same mistake in both"],
];
const button = (key: string, label: string, attrs: string, main = false): string => `<button type="button" class="btn${main ? " btn--main" : ""}" data-k="b-${key}" ${attrs}>${label}</button>`;

/** The words beside the table: a guided step, the answer to a question, or what to try. */
export function beside(demo: Demo<State>, s: State, run: Run): string {
  if (own(s) > 0 || (s.ask && s.part === "ledgers")) return guide(demo, s, "h3");
  const { title, text } = words(s, run);
  const breaks = BREAKS.map(([id, label]) => button(id, label, `aria-pressed="${s.run === id}" data-set="${patch({ run: id, open: "" })}"`)).join("");
  return (
    `<h3 data-k="h">${title}</h3>${text.map((t, i) => `<p data-k="p${i}">${t}</p>`).join("")}` +
    `<div class="go" data-k="walk">${button("walk", "Walk through it", `data-step="${SCENES.length + 1}"`, true)}</div>` +
    `<div class="tries" data-k="tries"><p data-k="tl">Try to break it</p><div class="tries__row" data-k="tr">${breaks}${button("reset", "Reset", `data-set="${patch({ run: "asis", open: "", line: LINE, chip: "over" })}"`)}</div></div>`
  );
}

export function table(s: State, run: Run): { over: string; main: string } {
  return {
    over: `<p class="say" data-k="say">${tie(say(s, run))}</p><div class="work-line" id="work-line" data-k="work" aria-live="polite">${work(s, run)}</div>`,
    main: `<div class="sheet" data-k="sheet">${sheet(s, run)}<div class="key" data-k="key">${key(s, run)}</div></div>`,
  };
}
