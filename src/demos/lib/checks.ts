import { count, esc } from "./html.ts";

export interface Check {
  name: string;
  /** How many cases broke the rule, and the first of them. */
  bad: number;
  first: string;
  unit: [string, string];
}

export interface CheckSet {
  title: string;
  /** What the checks run over, such as "all 4,278 date ranges in the sample". */
  over: string;
  /** The label on the switch that breaks the rule on purpose. */
  bug: string;
  run: (bug: boolean) => Check[];
}

export const checksHtml = (list: Check[]): string =>
  list
    .map(
      (c) =>
        `<li${c.bad ? ' class="bad"' : ""}><b>${c.bad ? "Fail" : "Pass"}</b><span>${esc(c.name)}` +
        `${c.bad ? `<small>${count(c.bad, ...c.unit)} ${c.bad === 1 ? "fails" : "fail"}. ${esc(c.first)}</small>` : ""}</span></li>`,
    )
    .join("");
