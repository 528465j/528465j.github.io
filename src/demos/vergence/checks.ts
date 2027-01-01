// What must hold for the page to be fair to the code. Runs in the build, in the tests and on the page.
import type { CheckSet } from "../lib/checks.ts";
import { num } from "../lib/html.ts";
import data from "./runs.json" with { type: "json" };
import { LINE, RUNS, STOPS, split, type Found, type RunName } from "./model.ts";
import { ACCOUNTS, JOURNALS, LINES } from "./trace.ts";

const NAMES: Record<RunName, string> = { asis: "the ledgers as delivered", journal: "a whole journal copied", garble: "an amount garbled", both: "the same mistake in both" };
const names = Object.keys(RUNS) as RunName[];
const every = names.flatMap((run) => STOPS.map((line) => ({ run, line })));
const only = names.map((run) => ({ run, line: LINE }));

/** The rows drawn in the pictures, added up again: each journal's debits less its credits, and each account's rows less its balance. */
const cents = (n: number): number => Math.round(n * 100);
const sum = (of: (l: (typeof LINES)[number]) => boolean, side: "debit" | "credit"): number => LINES.reduce((n, l) => n + (of(l) ? cents(l[side]) : 0), 0);
const gaps = [
  ...JOURNALS.map((j) => ({ check: "C1", at: j.id, size: Math.abs(sum((l) => l.journal === j.id, "debit") - sum((l) => l.journal === j.id, "credit")) })),
  ...ACCOUNTS.filter((a) => a.lines).map((a) => ({ check: "C2", at: a.code, size: Math.abs(cents(a.opening) + sum((l) => l.account === a.code, "debit") - sum((l) => l.account === a.code, "credit") - cents(a.balance)) })),
];

export const checks: CheckSet = {
  title: "Checks on what this page shows",
  over: `${names.length} recorded runs, with the line at each of ${num(STOPS.length)} amounts`,
  bug: "Plant a bug: hide the differences below the line",
  run(bug) {
    const sides = (run: RunName, line: number) => {
      const s = split(RUNS[run], line);
      return bug ? { above: s.above, below: [] as Found[] } : s;
    };
    const check = (name: string, cases: { run: RunName; line: number }[], holds: (run: RunName, line: number) => boolean, unit: [string, string]) => {
      const bad = cases.filter((c) => !holds(c.run, c.line));
      return { name, bad: bad.length, first: bad.length ? `First failure: ${NAMES[bad[0].run]}, with the line at $${num(bad[0].line)}.` : "", unit };
    };
    return [
      check("Every row that came in was accepted or set aside", only, (run) => RUNS[run].received === RUNS[run].accepted + RUNS[run].aside, ["run", "runs"]),
      check("Every difference is listed, wherever the line sits", every, (run, line) => sides(run, line).above.length + sides(run, line).below.length === RUNS[run].found.length, ["setting", "settings"]),
      check("A difference of exactly the line is not above it", every, (run, line) => !sides(run, line).above.some((x) => x.value <= line), ["setting", "settings"]),
      check(
        "At $1,000, the counts match the ones Vergence printed",
        only,
        (run) => {
          const said = /Exceptions +: (\d+) +\| +above materiality (\d+) \| below (\d+)/.exec(data.runs[run].says)!;
          const { above, below } = sides(run, LINE);
          return +said[1] === RUNS[run].found.length && +said[2] === above.length && +said[3] === below.length;
        },
        ["run", "runs"],
      ),
      check(
        "A change adds its own differences and leaves the first 9 alone",
        only,
        (run) => {
          const planted = (r: RunName) => RUNS[r].found.filter((x) => /^D\d$/.test(x.cause)).map((x) => `${x.check} ${x.cause} ${x.value}`).sort().join();
          return planted(run) === planted("asis");
        },
        ["run", "runs"],
      ),
      (() => {
        const bad = gaps.filter((g) => g.size !== cents(RUNS.asis.found.find((x) => x.check === g.check && x.at === g.at)?.value ?? 0));
        return { name: `The rows in the pictures add up to the gaps Vergence reported, in ${JOURNALS.length} journals and ${gaps.length - JOURNALS.length} accounts`, bad: bad.length, first: bad.length ? `First failure: ${bad[0].at}.` : "", unit: ["gap", "gaps"] };
      })(),
    ];
  },
};
