// The demonstration at the top of the page: one run of Vergence, stage by stage.
// Every picture is drawn from the record of a real run, and built up in beats so that it can play.
// With no script, on paper, or with motion turned off, each one is drawn finished.
import { count, esc, num, patch } from "../lib/html.ts";
import type { State } from "./demo.ts";
import { COMMIT, LINE, RUNS } from "./model.ts";
import { ACCOUNTS, BARE, CHECKED, COLD, COPIES, FILES, JOURNALS, LINES, NAMES, NUDGE, PAPERS, SETTINGS, WAITING, WARM, YEAR, type Check, type File, type FileName, type Line, type Name } from "./trace.ts";

/** The beat of a picture that is finished, or that was never played. */
export const DONE = 99;
/** The beat a stage opens on: the first one where things may move, and otherwise the finished picture. */
export const opens = (): number => (typeof matchMedia === "function" && !matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : DONE);

export interface Scene {
  /** Its name on the two lines above the picture. */
  stop: string;
  title: string;
  /** What it came to, under its name once it has run. */
  tally: string;
  /** How long each beat is held, in milliseconds. The last one is the pause before the next stage. */
  beats: number[];
  /** Where it is in the public code, and what decides it. */
  code: string;
  by: string;
  words: (s: State, beat: number) => string[];
  /** What a visitor can change here. */
  tries?: (s: State, beat: number) => string;
  draw: (s: State, beat: number) => string;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** 2025-06-28 becomes 28 June 2025 */
export const day = (iso: string): string => `${+iso.slice(8)}\u00a0${MONTHS[+iso.slice(5, 7) - 1]}\u00a0${iso.slice(0, 4)}`;
export const money = (n: number): string => `${n < 0 ? "-" : ""}$${num(Math.abs(n))}`;
/** Marks one thing in a group, so it can arrive a moment after the one before it. */
const nth = (i: number): string => `style="--i:${i}"`;
const cls = (...names: (string | false | undefined)[]): string => names.filter(Boolean).join(" ");
/** A change a visitor makes in a picture. It stops the run from moving on by itself. */
const set = (change: Partial<State>): string => `data-set="${patch({ auto: false, beat: DONE, ...change })}"`;
/** Part of a picture that can be pressed. The page as it is built has no script yet, so there it is only the picture. */
const press = (s: State, look: string, attrs: string, inside: string): string => (s.whole ? `<span class="${look}">${inside}</span>` : `<button type="button" class="${look}" ${attrs}>${inside}</button>`);
const pick = (key: string, label: string, on: boolean, change: Partial<State>): string =>
  `<button type="button" class="btn btn--small" data-k="t-${key}" aria-pressed="${on}" ${set(change)}>${label}</button>`;
const tries = (label: string, buttons: string): string => `<div class="tries" data-k="tries"><p data-k="tl">${label}</p><div class="tries__row" data-k="tr">${buttons}</div></div>`;

// ---------- 1. Arrive ----------

const SHOWN = 8;
const changed = [...FILES.gl.sha256].filter((c, i) => c !== NUDGE.sha256[i]).length;

function arrived(key: "gl" | "tb", title: string, s: State, beat: number): string {
  const f: File = FILES[key];
  const other = key === "gl" && s.nudge;
  const sha = other ? NUDGE.sha256 : f.sha256;
  const read = beat > 0;
  const rows = f.rows.slice(0, SHOWN).map((r, i) => {
    let text = esc(r.join(","));
    if (key === "gl" && i === NUDGE.row) text = text.replace(NUDGE.from, `<mark class="${other ? "on" : ""}">${other ? NUDGE.to : NUDGE.from}</mark>`);
    return `<span ${nth(i)}>${text}</span>`;
  });
  const more = f.count - SHOWN;
  // Each character of the fingerprint is a bar, as tall as its value from 0 to f
  const bars = [...sha].map((c, i) => `<i data-k="h${i}" class="${other && c !== f.sha256[i] ? "on" : ""}" style="--i:${i};--h:${read ? (parseInt(c, 16) / 15).toFixed(2) : 0}"></i>`).join("");
  return (
    `<div class="${cls("came", read && "is-read")}" data-k="${key}">` +
    `<div class="came__head" data-k="head"><p><b>${title}</b> <code>${f.name}</code><small>${count(f.count, "row")}, ${f.headers.length} columns, ${num(f.bytes)} bytes</small></p>` +
    `<div class="print" data-k="print"><div class="print__bars" data-k="bars" aria-hidden="true">${bars}</div><p data-k="p-${read ? sha.slice(0, 6) : ""}"><span class="sr">Its fingerprint: </span><code>${read ? sha.match(/.{8}/g)!.map((x, i) => `<span ${nth(i)}>${x}</span>`).join(" ") : "&nbsp;"}</code></p></div></div>` +
    `<div class="raw" data-k="raw" aria-hidden="true"><b>${f.headers.map((h) => `<u data-fly="${key === "gl" ? `n:${esc(h)}` : ""}">${esc(h)}</u>`).join(",")}</b>${rows.join("")}${more ? `<i>and ${more} more rows</i>` : ""}</div>` +
    `</div>`
  );
}

const arrive: Scene = {
  stop: "Arrive",
  title: "Two files that should agree",
  tally: "2 files",
  beats: [1300, 2400, 3200],
  code: "s0_ingest.py",
  by: "Rules only",
  words: (s) =>
    s.nudge
      ? [`One digit changed, and ${changed} of the fingerprint’s 64 characters changed with it. An altered file can’t pass for the one that arrived.`]
      : [
          "A general ledger lists every transaction. A trial balance sums it up, with one closing balance for each account.",
          "Each file gets a SHA-256 fingerprint before anything interprets it, and every value is read as plain text. So nothing is rounded, and every result can be traced to the exact file it came from.",
        ],
  tries: (s) => tries("Try it", pick("nudge", s.nudge ? "Put the digit back" : "Change one digit", false, { nudge: !s.nudge })),
  draw: (s, beat) => `<div class="arrive" data-k="arrive">${arrived("gl", "General ledger", s, beat)}${arrived("tb", "Trial balance", s, beat)}</div>`,
};

// ---------- 2. Match ----------

const BOOKS: Record<FileName, string> = { gl: "Client A’s ledger", tb: "Client A’s trial balance", b: "Client B’s ledger" };
/** The first thing in a column, cut to what fits beside its name. */
const sample = (text: string): string => (text.length > 25 ? `${text.slice(0, 23).trimEnd()}…` : text);
/** Where each gate stands along a name's line. */
const POST = [1 / 6, 3 / 6, 5 / 6];
/** With no model: the waiting name that came closest to a known one, and what it would have been taken for. */
function closest(file: FileName): { name: string; near: string; field: string; score: string } {
  const all = Object.entries(BARE[file]).map(([name, why]) => {
    const [, near, field, score] = /synonym '(\w+)' for (\w+) scored ([\d.]+)/.exec(why)!;
    return { name, near, field, score, right: COLD[file].columns.find((c) => c.from === name)!.to === field };
  });
  return all.filter((x) => !x.right).sort((a, b) => +b.score - +a.score)[0];
}
const tier = (c: Name): string => (c.tier === 3 ? "the model proposes" : c.tier === 2 ? "a known name for" : "on record as");

function wire(c: Name, i: number, s: State, beat: number): string {
  const waits = c.waits;
  // Before the last gate, a line is only as long as it has been followed
  const far = beat === 0 ? 0 : beat === 1 ? POST[0] : waits ? (beat === 2 ? POST[1] : POST[2]) : 1;
  const met = beat >= (waits ? 3 : 2);
  const none = waits && s.bare;
  const open = s.name === c.from;
  const line =
    `<span class="wire__from"><b data-fly="n:${esc(c.from)}">${esc(c.from)}</b> <small>${esc(sample(FILES[s.file].rows[0][i]))}</small></span>` +
    `<span class="wire__run"><i class="go" style="--to:${far.toFixed(4)}"></i><i class="on"></i><i class="at" style="--at:${POST[waits ? 2 : 1].toFixed(4)}"></i></span>` +
    `<span class="wire__to">${met ? (none ? `<em>nothing proposed</em>` : `<span class="sr">${tier(c)} </span><b>${c.to}</b>${waits ? ` <small>${c.sure.toFixed(2)}</small>` : ""}`) : ""}</span>`;
  const look = cls("wire", waits && "wire--ask", met && "is-met", none && "is-none", open && "is-open");
  return `<li data-k="w${i}" ${nth(i)}>${press(s, look, `aria-expanded="${open}" ${set({ name: open ? "" : c.from })}`, line)}</li>`;
}

const match: Scene = {
  stop: "Match",
  title: "Same meaning, different names",
  tally: `${NAMES.all} names`,
  beats: [1000, 1300, 2000, 2200, 3600],
  code: "s1_mapping.py",
  // The public code has no live model attached, and the page says so wherever it shows one proposing
  by: "The one step where a model may speak. Here it is a stand-in that returns fixed proposals.",
  words: (s) => {
    if (!s.bare)
      return [
        "Every provider names its columns its own way. Vergence looks first at names a person has approved, then at a list of known names.",
        "Only what is left goes to a language model. It can propose, but only from a fixed list of fields, and it can’t decide.",
      ];
    const near = closest(s.file);
    return [
      "With no model attached, the same names wait and nothing is guessed. A person adds each one to the list of known names instead.",
      `<b>${near.name}</b> comes closest to “${near.near}”, which would mean ${near.field}, the wrong field. It scores ${near.score}, short of the ${SETTINGS.CLIENT_A.gate} it needs.`,
    ];
  },
  tries: (s) =>
    tries(
      "Try another file, or no model",
      (Object.keys(BOOKS) as FileName[]).map((f) => pick(f, BOOKS[f], s.file === f, { file: f, name: "" })).join("") + pick("bare", "Take the model away", s.bare, { bare: !s.bare, name: "" }),
    ),
  draw: (s, beat) => {
    const { columns } = COLD[s.file];
    const waits = columns.filter((c) => c.waits).length;
    const open = columns.find((c) => c.from === s.name);
    const gate = (i: number, name: string, n: number, off = false): string =>
      `<span class="${cls("gate-post", beat > i && "is-on", off && "is-off")}" ${nth(i)}><b>${name}</b> <em>${beat > i ? n : "&nbsp;"}</em></span>`;
    let foot = "";
    if (open) {
      const why = open.waits && s.bare ? BARE[s.file][open.from] : open.why;
      foot = `<b>${esc(open.from)}.</b> Vergence’s own words: “${esc(why)}”.${open.waits ? " It waits for a person." : ""}`;
    } else if (beat > 3) foot = `<b>${columns.length - waits} matched by rule. ${waits} wait for a person.</b>${s.whole ? "" : ` <span class="screen-only">Press a name to see why.</span>`}`;
    return (
      `<div class="match" data-k="match">` +
      `<div class="match__heads" data-k="heads"><span>In the file</span><span class="posts">${gate(0, "On record", 0)}${gate(1, "Known names", columns.length - waits)}${gate(2, "The model", s.bare ? 0 : waits, s.bare)}</span><span>What it means</span></div>` +
      `<ul class="wires" data-k="wires">${columns.map((c, i) => wire(c, i, s, beat)).join("")}</ul>` +
      `<p class="came-to" data-k="foot">${foot || "&nbsp;"}</p></div>`
    );
  },
};

// ---------- 3. Approve ----------

export const everyone = (s: State): boolean => WAITING.every((w) => s.ok.includes(w.from));

const approve: Scene = {
  stop: "Approve",
  title: "It stops for a person",
  tally: `${NAMES.waiting} approved`,
  beats: [1500, 1600],
  code: "approve.py",
  by: "A person decides",
  words: (s) =>
    everyone(s)
      ? [
          `All ${NAMES.all} names are now on record: ${NAMES.ruled} matched by rule, and ${NAMES.waiting} approved by ${s.whole ? "a person" : "you"}.`,
          "Vergence starts again from the top. This time it knows every name.",
        ]
      : [
          `All ${NAMES.waiting} proposals are above the ${SETTINGS.CLIENT_A.gate} mark. They wait anyway, because nobody has approved this provider before.`,
          "The run ends here with exit code 2, and nothing is compared until someone takes responsibility for these names.",
        ],
  draw: (s, beat) => {
    const all = everyone(s);
    const done = WAITING.filter((w) => s.ok.includes(w.from)).reduce((n, w) => n + w.files, 0);
    const rows = WAITING.map((w, i) => {
      const ok = s.ok.includes(w.from);
      const next = ok ? s.ok.filter((x) => x !== w.from) : [...s.ok, w.from];
      return (
        `<li class="${cls("plea", ok && "is-ok")}" data-k="${esc(w.from)}" ${nth(i)}>` +
        `<span class="plea__from"><b data-fly="n:${esc(w.from)}">${esc(w.from)}</b><small>${w.files > 1 ? "in both files" : "in the ledger"}</small></span>` +
        `<span class="plea__to"><b>${w.to}</b><small>“${esc(w.why)}”</small></span>` +
        `<span class="plea__sure">${w.sure.toFixed(2)}</span>` +
        press(s, cls("btn btn--small plea__ok", ok && "is-on"), `data-k="ok" aria-pressed="${ok}" aria-label="${ok ? "Approved" : "Approve"}: ${esc(w.from)} means ${w.to}" data-set="${patch({ ok: next, beat: DONE })}"`, ok ? "Approved" : "Approve") +
        `<i class="plea__line" aria-hidden="true"></i></li>`
      );
    }).join("");
    const slots = Array.from({ length: NAMES.all }, (_, i) => `<i class="${i < NAMES.ruled ? (all ? "on" : "") : cls("ask", i - NAMES.ruled < done && "on")}" ${nth(i)}></i>`).join("");
    return (
      `<div class="${cls("desk", all && "is-open", beat === 0 && "is-coming")}" data-k="desk">` +
      `<p class="desk__say" data-k="say"><b>${all ? "Approved" : "Stopped"}</b> <span>${all ? `${NAMES.all} names go on record` : "Exit code 2: a person is needed"}</span></p>` +
      `<ul class="pleas" data-k="pleas">${rows}</ul>` +
      `<div class="desk__gate" data-k="gate" aria-hidden="true"><i></i></div>` +
      `<div class="record" data-k="record"><p><b>On record</b> <span>${all ? NAMES.all : 0} of ${NAMES.all}</span></p><div class="record__slots" aria-hidden="true">${slots}</div>` +
      `<p class="record__key"><span><i></i>${NAMES.ruled} matched by rule</span><span><i class="ask"></i>${NAMES.waiting} need a person</span></p></div>` +
      `</div>`
    );
  },
};

// ---------- 4. Check ----------

/** One row of either file. It keeps its name from picture to picture, so it can glide between them. */
const bit = (l: Line, more = ""): string =>
  `<i class="${cls("bit", more)}" data-k="r${l.i}" data-fly="r${l.i}" ${nth(l.i)} data-tip="${esc(l.journal)}, line ${l.line}|${esc(l.name)}, ${day(l.date)}, ${l.debit ? `debit ${money(l.debit)}` : `credit ${money(l.credit)}`}"><span>${l.journal.slice(2)}.${l.line}</span></i>`;
const book = (code: string, more = ""): string => {
  const i = ACCOUNTS.findIndex((a) => a.code === code);
  const a = ACCOUNTS[i];
  return `<i class="${cls("bit bit--tb", more)}" data-k="t${i}" data-fly="t${i}" ${nth(LINES.length + i)} data-tip="${a.code} ${esc(a.name)}|Closing balance ${money(a.balance)}, in the trial balance"><span>${a.code}</span></i>`;
};
const twin = new Set(COPIES.flat());
const garbled = LINES.find((l) => l.journal === "J-1007" && l.line === "1")!;

const check: Scene = {
  stop: "Check",
  title: "Nothing fixed, nothing dropped",
  tally: `${RUNS.asis.received} rows`,
  beats: [1500, 2500, 2200, 3600],
  code: "s2_validate.py",
  by: "Rules only",
  words: (s) =>
    s.garble
      ? [
          `Someone typed a letter O for a zero. In Vergence’s words, “${esc(/: (.*)$/.exec(RUNS.garble.setAside[0])![1])}”.`,
          "So the row is set aside whole, exactly as it came, with its reason. A guess would have been quicker, and nobody would ever have known.",
        ]
      : [
          "Every row is read against the rule for each field: a real date, an exact amount, nothing missing and nothing unexpected.",
          `One ledger line is there twice. The pair is marked, and both stay. Rows received must equal rows accepted plus rows set aside, or the run halts.`,
        ],
  tries: (s) => tries("Try it", pick("garble", s.garble ? "Put the amount back" : "Garble one amount", false, { garble: !s.garble })),
  draw: (s, beat) => {
    const run = s.garble ? RUNS.garble : RUNS.asis;
    const inside = beat > 0;
    const bad = (l: Line): boolean => s.garble && l.i === garbled.i;
    const tiles = (lines: Line[]): string => lines.map((l) => bit(l, cls(beat > 1 && !s.garble && twin.has(l.i) && "is-twin", bad(l) && "is-bad"))).join("");
    const books = ACCOUNTS.map((a) => book(a.code)).join("");
    const note = s.garble
      ? `<p class="came-to" data-k="foot"><b>${run.received} came in: ${run.accepted} accepted and ${run.aside} set aside.</b> The sum holds, so the run goes on.</p>`
      : `<p class="came-to" data-k="foot">${beat > 1 ? `<b>${run.received} came in: ${run.accepted} accepted and ${run.aside} set aside.</b> ${beat > 2 ? `The two marked in blue are journal J-1015, line 1, twice.` : ""}` : "&nbsp;"}</p>`;
    return (
      `<div class="${cls("sift", inside && "is-in", beat > 1 && "is-sure")}" data-k="sift">` +
      `<div class="sift__in" data-k="in"><p><b>${run.received} rows come in</b> <span>${LINES.length} from the ledger and ${ACCOUNTS.length} from the trial balance</span></p><div class="bits" data-k="b" aria-hidden="true">${inside ? `<i class="bit bit--left"></i>`.repeat(run.received) : tiles(LINES) + books}</div></div>` +
      `<ul class="sift__rules" data-k="rules"><li>Nothing missing</li><li>A real date</li><li>An exact amount</li><li>Nothing unexpected</li></ul>` +
      `<div class="sift__ok" data-k="ok"><p><b>Accepted</b><span>Every field passed its rule</span><em>${inside ? run.accepted : 0}</em></p><div class="bits" data-k="b">${inside ? tiles(LINES.filter((l) => !bad(l))) + books : ""}</div></div>` +
      `<div class="sift__no" data-k="no"><p><b>Set aside</b> <em>${inside ? run.aside : 0}</em></p><div class="bits" data-k="b">${inside ? tiles(LINES.filter(bad)) : ""}</div><small>${s.garble ? `Row ${/\d+/.exec(RUNS.garble.setAside[0])![0]} of the ledger, field “debit”: <b>22O00.00</b>` : "A row that breaks a rule lands here, untouched"}</small></div>` +
      `${note}</div>`
    );
  },
};

// ---------- 5. Compare ----------

/** Each difference of the run, numbered in the order Vergence wrote them down. */
const FOUND = RUNS.asis.found.map((x, i) => ({ ...x, i }));
const gaps = (id: string) => FOUND.filter((x) => x.check === id);
const gap = (id: string, at: string) => gaps(id).find((x) => x.at === at);
const chip = (x: { i: number; value: number }): string => `<b class="${cls("gap", x.value > LINE && "gap--up")}" data-k="g${x.i}" data-fly="g${x.i}">${money(x.value)}</b>`;

const SHORT: Record<string, string> = { C1: "Journal balance", C2: "Ledger to trial balance", C3: "Account completeness", C4: "Period cutoff", C5: "Rollforward", C6: "Trial balance total", DEDUPE: "Duplicates" };
const lists = (parts: string[]): string => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`);
const late = LINES.filter((l) => l.date < YEAR[0] || l.date > YEAR[1]);
const lone = ACCOUNTS.filter((a) => !a.lines);
const apart = ACCOUNTS.filter((a) => a.ledger !== a.balance);
const uneven = JOURNALS.filter((j) => j.debits !== j.credits);
const copied = LINES[COPIES[0][0]];
/** The question each check asks, and what it found. */
const ASKS: Record<string, [string, string]> = {
  C1: ["In every journal, debits should equal credits.", `${JOURNALS.length - uneven.length} of ${JOURNALS.length} journals meet. ${lists(uneven.map((j) => `${j.id} is out by ${money(Math.abs(j.debits - j.credits))}`))}.`],
  C2: ["For each account, does the ledger add up to the trial balance’s figure?", `${ACCOUNTS.length - apart.length} of ${ACCOUNTS.length} accounts meet. ${lists(apart.map((a) => `${a.code} is out by ${money(Math.abs(a.ledger - a.balance))}`))}.`],
  C3: ["Is every account in both files?", `Not ${lone.map((a) => `${a.code} ${a.name}, with ${money(a.balance)} in the trial balance and no ledger lines`).join()}.`],
  C4: ["Is every posting dated inside the year?", `Not ${late.map((l) => `${money(l.debit || l.credit)} in journal ${l.journal}, dated ${day(l.date)}. The year starts on ${day(YEAR[0])}`).join()}.`],
  C5: ["Do last year’s closing balances match this year’s opening ones?", "Skipped, because no earlier year is loaded. It says so, so nobody can take silence for a pass."],
  C6: ["Do the closing balances sum to zero?", `No. They sum to ${money(gaps("C6")[0].value)}.`],
  DEDUPE: ["Is any ledger line there twice?", `Yes: journal ${copied.journal}, line ${copied.line}, for ${money(copied.debit || copied.credit)}. All eight fields it compares are the same.`],
};

/** Each check in turn: its rows gather, then its lines close, or don't. */
const TURNS = CHECKED.flatMap((c): { c: Check; shut: boolean }[] => (c.ran ? [{ c, shut: false }, { c, shut: true }] : [{ c, shut: true }]));
const turn = (s: State, beat: number): { c: Check; shut: boolean; ran: number } => {
  const own = CHECKED.findIndex((c) => c.id === s.check);
  if (own >= 0) return { c: CHECKED[own], shut: true, ran: CHECKED.length };
  const at = Math.min(beat, TURNS.length - 1);
  const { c, shut } = TURNS[at];
  return { c, shut, ran: CHECKED.indexOf(c) + (shut ? 1 : 0) };
};

interface Pair {
  name: string;
  more?: string;
  up: string;
  down: string;
  a?: string;
  b?: string;
  gap?: string;
  /** Nothing at all on the upper side. */
  empty?: boolean;
  open?: boolean;
}
/** Two lines that meet where two figures agree. Where they don't, the space between them is the difference. */
const pair = (p: Pair, i: number, shut: boolean): string =>
  `<div class="${cls("pair", (!shut || p.open) && "is-open", shut && p.gap && "is-apart", p.empty && "is-empty")}" data-k="p${i}" ${nth(i)}>` +
  `<div class="pair__up" data-k="u">${p.up}</div><span class="pair__a" data-k="a">${p.a ?? ""}</span><div class="meet" data-k="m"><i></i>${shut && p.gap ? p.gap : ""}<i></i></div><span class="pair__b" data-k="b">${p.b ?? ""}</span>` +
  `<div class="pair__down" data-k="d">${p.down}</div><span class="pair__name" data-k="n"><b>${p.name}</b>${p.more ? ` <small>${p.more}</small>` : ""}</span></div>`;
const figure = (n: number): string => num(n);

/** A ledger row, with the copied line still marked. Three checks see it, and it is one mistake. */
const row = (l: Line): string => bit(l, twin.has(l.i) ? "is-twin" : "");
const ledgerRows = (code: string): string => LINES.filter((l) => l.account === code).map(row).join("");
const months = Array.from({ length: 13 }, (_, i) => {
  const at = new Date(Date.UTC(+YEAR[0].slice(0, 4), +YEAR[0].slice(5, 7) - 2 + i, 1));
  return at.toISOString().slice(0, 7);
});

function picture(c: Check, shut: boolean): { html: string; kind: string; rest: string } {
  const spare = (tb: boolean): string => (tb ? ACCOUNTS.map((a) => book(a.code)).join("") : LINES.map((l) => bit(l)).join(""));
  if (c.id === "C1")
    return {
      kind: "pairs pairs--many",
      html: JOURNALS.map((j, i) => {
        const own = LINES.filter((l) => l.journal === j.id);
        const g = gap("C1", j.id);
        return pair({ name: j.id, up: own.filter((l) => l.debit).map(row).join(""), down: own.filter((l) => l.credit).map(row).join(""), a: figure(j.debits), b: figure(j.credits), gap: g && chip(g) }, i, shut);
      }).join(""),
      rest: spare(true),
    };
  if (c.id === "C2" || c.id === "C3")
    return {
      kind: "pairs",
      html: ACCOUNTS.map((a, i) => {
        const g = gap(c.id, a.code);
        return pair({ name: a.code, more: a.name, up: ledgerRows(a.code), down: book(a.code), a: c.id === "C2" ? figure(a.ledger) : a.lines ? "in the ledger" : "", b: c.id === "C2" ? figure(a.balance) : "in the balance", gap: g && chip(g), empty: c.id === "C3" && !a.lines }, i, shut);
      }).join(""),
      rest: "",
    };
  if (c.id === "C4") {
    const g = gaps("C4")[0];
    return {
      kind: "year",
      html: months
        .map((m, i) => {
          const own = LINES.filter((l) => l.date.startsWith(m));
          const out = own.some((l) => late.includes(l));
          const name = MONTHS[+m.slice(5) - 1];
          return `<div class="${cls("month", !i && "month--out", out && shut && "is-out")}" data-k="m${i}"><div class="month__up" data-k="u">${out && shut ? chip(g) : ""}${own.map((l) => bit(l, cls(shut && late.includes(l) && "is-bad"))).join("")}</div><span class="month__name" data-k="n"><b>${name.slice(0, 3)}</b> <small>${m.slice(0, 4)}</small></span></div>`;
        })
        .join(""),
      rest: spare(true),
    };
  }
  if (c.id === "C5")
    return {
      kind: "pairs pairs--skip",
      html: ACCOUNTS.map((a, i) => pair({ name: a.code, more: a.name, up: `<i class="bit bit--none"></i>`, down: book(a.code), a: "last year", b: "this year", open: true }, i, true)).join(""),
      rest: spare(false),
    };
  if (c.id === "C6") {
    const g = gaps("C6")[0];
    const side = (up: boolean): string => ACCOUNTS.filter((a) => a.balance > 0 === up).map((a) => `<span class="sum" data-k="s${a.code}">${book(a.code)} ${figure(Math.abs(a.balance))}</span>`).join("");
    const total = (up: boolean): number => ACCOUNTS.filter((a) => a.balance > 0 === up).reduce((n, a) => n + Math.abs(a.balance), 0);
    return {
      kind: "pairs pairs--one",
      html: pair({ name: "All 8 closing balances", up: side(true), down: side(false), a: `Debit balances ${figure(total(true))}`, b: `Credit balances ${figure(total(false))}`, gap: chip(g) }, 0, shut),
      rest: spare(false),
    };
  }
  const [x, y] = COPIES[0].map((i) => LINES[i]);
  const g = gaps("DEDUPE")[0];
  const same: [string, string][] = [["Entity", FILES.gl.rows[x.i][0]], ["Account", x.account], ["Date", day(x.date)], ["Journal", x.journal], ["Line", x.line], ["Debit", x.debit.toFixed(2)], ["Credit", x.credit.toFixed(2)], ["Description", x.words]];
  const whole = (l: Line): string => `<div class="same__row" data-k="s${l.i}">${bit(l, cls(shut && "is-twin"))}${same.map(([, v]) => `<span>${esc(v)}</span>`).join("")}</div>`;
  return {
    kind: "twins",
    html:
      `<div class="same" data-k="same"><div class="same__row same__head" data-k="h"><i></i>${same.map(([k]) => `<span>${k}</span>`).join("")}</div>${whole(x)}<div class="same__is" data-k="is"><i></i>${same.map((_, i) => `<span class="${shut ? "on" : ""}" ${nth(i)}></span>`).join("")}</div>${whole(y)}</div>` +
      `<p class="same__say" data-k="say">${shut ? `${chip(g)} <span>Marked for a person to judge. Two identical bank charges on one day can be a mistake, or can be right.</span>` : "&nbsp;"}</p>` +
      `<div class="bits bits--rest" data-k="r">${LINES.filter((l) => l !== x && l !== y).map((l) => bit(l)).join("")}</div>`,
    rest: spare(true),
  };
}

const compare: Scene = {
  stop: "Compare",
  title: "Seven checks, each on its own",
  tally: `${FOUND.length} gaps`,
  beats: TURNS.map(({ c, shut }) => (!c.ran ? 3000 : shut ? 2700 : 1300)),
  code: "s4_reconcile.py",
  by: "Arithmetic only",
  words: (s, beat) => {
    const { c, shut } = turn(s, beat);
    const [ask, found] = ASKS[c.id];
    return [`<b>${SHORT[c.id]}.</b> ${ask}`, shut ? found : "Its rows gather, and each side is added up.", "Each check reports what it sees, even when two of them see the same mistake. Nothing is netted off."];
  },
  draw: (s, beat) => {
    const { c, shut, ran } = turn(s, beat);
    const { html, kind, rest } = picture(c, shut);
    const [ask, found] = ASKS[c.id];
    const strip = CHECKED.map((x, i) => {
      const done = i < ran;
      const own = done ? gaps(x.id) : [];
      return (
        `<li data-k="${x.id}">` +
        press(s, cls("turn", done && "is-done", x.id === c.id && "is-on"), `aria-pressed="${x.id === c.id}" ${set({ check: x.id })}`, `<b>${SHORT[x.id]}</b><span class="turn__found">${!done ? "" : !x.ran ? "Skipped" : own.map((g) => (x.id === c.id ? `<b class="gap gap--ghost" data-k="h${g.i}">${money(g.value)}</b>` : chip(g))).join(" ")}</span>`) +
        `</li>`
      );
    }).join("");
    return (
      `<div class="compare" data-k="compare"><ul class="turns" data-k="turns">${strip}</ul>` +
      `<div class="${cls("pic", kind)}" data-k="pic-${c.id}" role="img" aria-label="${esc(`${SHORT[c.id]}. ${ask} ${found}`.replaceAll("\u00a0", " "))}">${html}</div>` +
      `<div class="spare" data-k="spare" aria-hidden="true">${c.ran ? `<span>${num(c.rows)} rows tested</span>` : `<span>0 rows tested</span>`}${rest ? `<div class="bits bits--rest" data-k="b">${rest}</div>` : ""}</div></div>`
    );
  },
};

// ---------- 6. Report ----------

export type Paper = keyof typeof PAPERS;
const PAPER: Record<Paper, { file: string; what: string }> = {
  register: { file: "exception_register.csv", what: "A row for every difference, with its size and the evidence in words" },
  statement: { file: "reconciliation_statement.md", what: "What was in scope, what agreed and what didn’t" },
  log: { file: "run_log.json", what: "Fingerprints and counts, so the run can be traced" },
  queue: { file: "review_queue.json", what: "Every name that needed a person, and why" },
};

const report: Scene = {
  stop: "Report",
  title: "Every gap is written down",
  tally: "4 files",
  beats: [2400, 2000, 3600],
  code: "s7_report.py",
  by: "Rules only",
  words: () => [
    `${FOUND.length} differences, each with its size and its evidence. The run ends with exit code 0, because finding a difference is the job, not a failure.`,
    "The values are never added across checks. One mistake can set off three of them, so a total would count it three times.",
  ],
  draw: (s, beat) => {
    const all = Object.entries(PAPER) as [Paper, (typeof PAPER)[Paper]][];
    const files = all
      .map(([id, p], i) => `<li data-k="${id}" ${nth(i)} class="${beat > 0 || id === "register" ? "is-out" : ""}">${press(s, cls("paper-pick", s.paper === id && "is-on"), `aria-pressed="${s.paper === id}" ${set({ paper: id })}`, `<b>${p.file.replaceAll("_", "_<wbr>")}</b><small>${p.what}</small>`)}</li>`)
      .join("");
    const inside =
      s.paper === "register"
        ? `<table class="register" role="table"><thead role="rowgroup"><tr role="row">${["Check", "Where", "Size", "Evidence, in Vergence’s words"].map((h) => `<th role="columnheader" scope="col">${h}</th>`).join("")}</tr></thead>` +
          `<tbody role="rowgroup">${FOUND.map((x) => `<tr role="row" data-k="e${x.i}" ${nth(x.i)}><th role="rowheader" scope="row">${SHORT[x.check]}</th><td role="cell">${x.at || "All"}</td><td role="cell">${chip(x)}</td><td role="cell">${esc(x.says)}</td></tr>`).join("")}</tbody></table>`
        : `<pre data-k="t">${esc(PAPERS[s.paper].trim())}</pre>`;
    return (
      `<div class="report" data-k="report"><ul class="papers" data-k="papers">${files}</ul>` +
      `<div class="page" data-k="page-${s.paper}" tabindex="0" role="region" aria-label="${PAPER[s.paper].file}">${inside}</div></div>`
    );
  },
};

// ---------- 7. Again ----------

const clientB = COLD.b.columns;
const again: Scene = {
  stop: "Again",
  title: "The second time, nobody is asked",
  tally: "0 questions",
  beats: [2600, 2800, 3400],
  code: "s1_mapping.py",
  by: "Rules only",
  words: (s) =>
    s.who === "b"
      ? [
          `Client B’s ledger names its ${clientB.length} columns its own way. ${clientB.filter((c) => !c.waits).length} match a known name, and ${clientB.filter((c) => c.waits).length} wait for a person once.`,
          `The code doesn’t change: each provider is one settings file. Client B’s sets its own line for what is material, ${money(+SETTINGS.CLIENT_B.tolerance)} against ${money(+SETTINGS.CLIENT_A.tolerance)}. The repository holds no trial balance for Client B, so its run stops there.`,
        ]
      : [
          `The first run asked the model about both files, then stopped for ${NAMES.waiting} columns. Now all ${NAMES.all} names are on record: no model call, nothing waiting, and the same ${FOUND.length} differences.`,
          "That is the part that saves time. A person answers each question once.",
        ],
  tries: (s) => tries("Compare", pick("a", "Client A, second run", s.who === "a", { who: "a" }) + pick("b", "Client B, first run", s.who === "b", { who: "b" })),
  draw: (s, beat) => {
    const b = s.who === "b";
    const later = !b && beat > 0;
    const names: [string, Name][] = b ? clientB.map((c): [string, Name] => [`b:${c.from}`, c]) : (["gl", "tb"] as const).flatMap((f) => COLD[f].columns.map((c): [string, Name] => [`${f}:${c.from}`, c]));
    const seat = (n: number): string => {
      const own = names.filter(([, c]) => (later ? 1 : c.tier) === n);
      return own.map(([key, c], i) => `<i class="${cls("tag-name", c.waits && !later && "is-ask", c.waits && later && "was-ask")}" data-k="${esc(key)}" data-fly="c:${esc(key)}" ${nth(i)}>${esc(c.from)}</i>`).join("");
    };
    const held = (n: number): number => names.filter(([, c]) => (later ? 1 : c.tier) === n).length;
    const calls = later ? WARM.gl.calls + WARM.tb.calls : b ? COLD.b.calls : NAMES.calls;
    const waits = later ? WARM.gl.waiting + WARM.tb.waiting : names.filter(([, c]) => c.waits).length;
    const col = (n: number, name: string, how: string): string => `<div class="seat" data-k="c${n}"><p><b>${name}</b> <em>${held(n)}</em><small>${how}</small></p><div class="seat__in" data-k="i">${seat(n)}</div></div>`;
    const fact = (key: string, what: string, n: string, hot: boolean): string => `<div data-k="${key}" class="${hot ? "is-hot" : ""}"><dt>${what}</dt><dd>${n}</dd></div>`;
    return (
      `<div class="again" data-k="again"><p class="again__run" data-k="run"><b>${b ? "Client B" : "Client A"}</b> ${b ? "First run, nothing on record" : later ? "Second run, after the approval" : "First run, nothing on record"}</p>` +
      `<div class="seats" data-k="seats">${col(1, "On record", "approved before")}${col(2, "Known names", "matched by rule")}${col(3, "The model", "proposes, then waits")}</div>` +
      `<dl class="facts-row" data-k="facts">${fact("calls", "Times the model was asked", String(calls), calls > 0)}${fact("waits", "Names waiting for a person", String(waits), waits > 0)}${fact("exit", "How the run ends", waits ? "Stops, exit code 2" : "Finishes, exit code 0", waits > 0)}</dl></div>`
    );
  },
};

export const SCENES: Scene[] = [arrive, match, approve, check, compare, report, again];
export const last = (n: number): number => SCENES[n - 1].beats.length - 1;
/** The beat to draw: a finished picture stays on its last one. */
export const now = (s: State, n = s.scene): number => Math.min(s.beat, last(n));
const CODE = `https://github.com/528465j/vergence/blob/${COMMIT}/src/`;

// ---------- The two lines above it, and the words beside it ----------

/** How far apart the two lines are, from the left end (0) to the right (1), in pixels. They never quite meet. */
const between = (x: number): number => 11 + 37 * (1 - x) ** 1.8;
const TALL = 52;
const edge = (up: boolean): string =>
  Array.from({ length: 41 }, (_, i) => i / 40)
    .map((x, i) => `${i ? "L" : "M"}${(x * 1000).toFixed(0)} ${(TALL / 2 + (up ? -1 : 1) * (between(x) / 2)).toFixed(2)}`)
    .join("");
const EDGES = `<path d="${edge(true)}"/><path d="${edge(false)}"/>`;

export function rail(s: State): string {
  const beat = now(s);
  const n = s.whole ? SCENES.length : s.scene;
  const done = beat / Math.max(1, last(s.scene));
  // The blue creeps on towards the next stage as this one plays
  const at = n === SCENES.length && done === 1 ? 1 : (n - 0.5 + 0.86 * done) / SCENES.length;
  const stops = SCENES.map((x, i) => {
    const past = i + 1 < n || (i + 1 === n && done === 1);
    const halt = i === 2 && n === 3 && !everyone(s) && beat > 0;
    return (
      `<li data-k="s${i}" class="${cls(i + 1 === n && "is-now", past && "is-past", halt && "is-halt")}"><button type="button" data-step="${i + 1}"${i + 1 === n ? ' aria-current="step"' : ""}>` +
      `<i style="--tall:${between((i + 0.5) / SCENES.length).toFixed(1)}px"></i><b>${x.stop}</b><small>${past ? (halt ? "Waiting" : x.tally) : halt ? "Waiting" : "&nbsp;"}</small></button></li>`
    );
  }).join("");
  const going = s.auto && !s.held && !(s.scene === 3 && beat === last(3) && !everyone(s));
  const fresh = !s.step && s.scene === 1 && !s.auto;
  const label = going ? "Pause" : s.held ? "Carry on" : fresh ? "Run Vergence" : "Run it from the start";
  return (
    `<button type="button" class="${cls("btn", fresh && "btn--main", "rail__play needs-js")}" data-k="play" data-play="${going ? "hold" : s.held ? "on" : "start"}"><i class="${going ? "is-going" : ""}" aria-hidden="true"></i>${label}</button>` +
    `<p class="rail__names" data-k="names" aria-hidden="true"><span>General ledger</span><span>Trial balance</span></p>` +
    `<div class="way" data-k="way" style="--at:${at.toFixed(4)}"><svg viewBox="0 0 1000 ${TALL}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${EDGES}</svg><svg class="been" viewBox="0 0 1000 ${TALL}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${EDGES}</svg><ol>${stops}</ol></div>`
  );
}

const button = (key: string, label: string, attrs: string, main = false): string => `<button type="button" class="btn${main ? " btn--main" : ""}" data-k="b-${key}" ${attrs}>${label}</button>`;

/** The words, what can be tried, and the way on. */
export function beside(s: State): string {
  const n = s.scene;
  const x = SCENES[n - 1];
  const beat = now(s);
  const words = `<div class="words" data-k="words">${x.words(s, beat).map((t, i) => `<p data-k="p${i}">${t}</p>`).join("")}</div>`;
  let on = n < SCENES.length ? button("next", `Next: ${SCENES[n].stop}`, `data-step="${n + 1}"`, s.step > 0) : button("next", "On to the two ledgers", `data-step="${n + 1}"`, true);
  if (n === 3)
    on = everyone(s)
      ? button("next", "Run it again", 'data-play="next"', true)
      : button("next", `Approve all ${NAMES.waiting}`, `data-set="${patch({ ok: WAITING.map((w) => w.from), beat: DONE })}"`, true) + button("skip", `Next: ${SCENES[n].stop}`, `data-step="${n + 1}"`);
  const back = n > 1 ? button("prev", "Back", `data-step="${n - 1}"`) : "";
  return `<h3 data-k="h">${x.title}</h3>${words}<div class="acts" data-k="acts">${x.tries?.(s, beat) ?? ""}<div class="go" data-k="go">${on}${back}</div></div>`;
}

/** One stage's picture, with where it lives in the code under it. */
function scene(s: State, n: number): string {
  const x = SCENES[n - 1];
  return (
    `<div class="scene scene--${n}" data-k="scene${n}"${s.whole && n > 1 ? " data-later" : ""}>` +
    (s.whole ? `<div class="scene__words"><p><b>${n}. ${x.title}</b></p>${x.words({ ...s, scene: n }, DONE).map((t) => `<p>${t}</p>`).join("")}</div>` : "") +
    x.draw({ ...s, scene: n }, now(s, n)) +
    `<p class="scene__code" data-k="code"><span>${x.by}</span> <a href="${CODE}${x.code}" target="_blank" rel="noopener">src/${x.code}</a></p></div>`
  );
}

/** The whole demonstration: the page as it is built holds all seven pictures, and a script then keeps one. */
export const pictures = (s: State): string => (s.whole ? SCENES.map((_, i) => scene({ ...s, ok: WAITING.map((w) => w.from), check: i === 4 ? "C2" : "" }, i + 1)).join("") : scene(s, s.scene));
