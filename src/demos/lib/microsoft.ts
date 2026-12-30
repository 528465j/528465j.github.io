// Colours code the way Microsoft’s own editors do. The SQL follows the editor inside Fabric (Monaco), word for word.
// The DAX follows Power BI. Only the words this site uses are listed, and a check compares them with Microsoft’s lists.
import { esc } from "./html.ts";

type Rule = [cls: string, pattern: string];
const word = (list: string): string => `(?:${list.trim().split(/\s+/).join("|")})\\b`;

const SQL: Rule[] = [
  ["c", "--[^\\n]*"],
  ["s", "'[^']*'"],
  ["n", "\\b\\d+(?:\\.\\d+)?\\b"],
  ["f", word("ROW_NUMBER COUNT SUM ROUND CAST COALESCE")],
  ["o", word("AND OR NOT IN IS NULL BETWEEN EXISTS ALL ANY LIKE JOIN INNER LEFT RIGHT OUTER CROSS UNION EXCEPT INTERSECT")],
  ["k", word("SELECT FROM WHERE WITH AS CASE WHEN THEN ELSE END OVER PARTITION BY ORDER GROUP HAVING ON DESC ASC CREATE VIEW TABLE INSERT INTO VALUES")],
  ["", "[A-Za-z_@#][\\w@#$]*"],
  ["o", "[<>=!%&+\\-*/|~^]+"],
];
const DAX: Rule[] = [
  ["c", "--[^\\n]*|//[^\\n]*"],
  ["s", '"[^"]*"'],
  ["t", "'[^']+'"],
  ["m", "\\[[^\\]]+\\]"],
  ["k", "(?:VAR|RETURN|DEFINE|MEASURE|EVALUATE)\\b"],
  ["f", "[A-Z][A-Z0-9.]+(?=\\s*\\()"],
  ["n", "\\b\\d+(?:\\.\\d+)?\\b"],
  ["", "[A-Za-z_]\\w*"],
];

function colour(text: string, rules: Rule[], extra?: (token: string, cls: string) => string): string {
  const all = new RegExp(rules.map(([, p]) => `(${p})`).join("|"), "g");
  let out = "";
  let from = 0;
  for (const m of text.matchAll(all)) {
    out += esc(text.slice(from, m.index));
    const at = m.slice(1).findIndex((g) => g !== undefined);
    const cls = extra?.(m[0], rules[at][0]) ?? rules[at][0];
    out += cls ? `<span class="${cls}">${esc(m[0])}</span>` : esc(m[0]);
    from = m.index + m[0].length;
  }
  return out + esc(text.slice(from));
}
export const sqlHtml = (text: string): string => colour(text, SQL);
/** Variables keep one colour wherever they appear, so the names are read from the code first. */
export function daxHtml(text: string): string {
  const own = new Set([...text.matchAll(/\bVAR\s+(\w+)/g)].map((m) => m[1]));
  const body = (code: string): string => colour(code, DAX, (token, cls) => (cls === "" && own.has(token) ? "v" : cls));
  // A measure starts with its own name, which can hold a number: “Advocates required to reach 3 stars =”
  return text
    .split("\n\n")
    .map((block) => {
      const [, notes, name, rest] = /^((?:--.*\n)*)([A-Z][^=\n]*=)?([\s\S]*)$/.exec(block)!;
      return body(notes) + esc(name ?? "") + body(rest);
    })
    .join("\n\n");
}
