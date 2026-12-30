// Colours code the way Microsoft’s own editors do: the SQL as in Fabric’s query editor, the DAX as in Power BI’s
// DAX query view. Only the words this site uses are listed.
import { esc } from "./html.ts";

type Rule = [cls: string, pattern: string];
type Paint = (token: string, cls: string, before: string) => string;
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
  ["name", "\\[[^\\]]+\\]"],
  ["k", word("VAR RETURN NOT IN DEFINE MEASURE EVALUATE ORDER BY ASC DESC")],
  ["f", "[A-Z][A-Z0-9.]+(?=\\s*\\()"],
  ["n", "\\b\\d+(?:\\.\\d+)?\\b"],
  ["t", "[A-Za-z_]\\w*"],
  ["bracket", "[(){}]"],
];

const span: Paint = (token, cls) => (cls ? `<span class="${cls}">${esc(token)}</span>` : esc(token));

function colour(text: string, rules: Rule[], paint: Paint = span): string {
  const all = new RegExp(rules.map(([, p]) => `(${p})`).join("|"), "g");
  let out = "";
  let from = 0;
  for (const m of text.matchAll(all)) {
    const [cls] = rules[m.slice(1).findIndex((g) => g !== undefined)];
    out += esc(text.slice(from, m.index)) + paint(m[0], cls, text[m.index - 1] ?? "");
    from = m.index + m[0].length;
  }
  return out + esc(text.slice(from));
}
/** The spaces that start a line, marked so a stylesheet can draw the editor’s thin guide lines through them. */
const guides = (html: string): string => html.replace(/^ +/gm, (spaces) => `<span class="dent">${spaces}</span>`);

export const sqlHtml = (text: string): string => guides(colour(text, SQL));

const BRACKET = /([()[\]{}])/;
/** Brackets take turns with three colours, one for each level, even inside a name such as [Score (%)]. */
function daxPaint(own: Set<string>): Paint {
  let depth = 0;
  const bracket = (b: string): string => span(b, `b${((/[([{]/.test(b) ? depth++ : --depth) % 3) + 1}`, "");
  return (token, cls, before) => {
    if (cls === "bracket") return bracket(token);
    if (cls === "name") {
      const kind = /[\w']/.test(before) ? "t" : "m"; // Straight after its table it’s a column. On its own it’s a measure.
      return token.split(BRACKET).filter(Boolean).map((part) => (BRACKET.test(part) ? bracket(part) : span(part, kind, ""))).join("");
    }
    return span(token, cls === "t" && own.has(token) ? "v" : cls, "");
  };
}
/** Variables keep one colour wherever they appear, so the names are read from the code first. */
export function daxHtml(text: string): string {
  const own = new Set([...text.matchAll(/\bVAR\s+(\w+)/g)].map((m) => m[1]));
  // A measure starts with its own name, which can hold a number: “Advocates required to reach 3 stars =”
  const measures = text.split("\n\n").map((block) => {
    const [, notes, name, rest] = /^((?:--.*\n)*)([A-Z][^=\n]*=)?([\s\S]*)$/.exec(block)!;
    return colour(notes, DAX) + esc(name ?? "") + colour(rest, DAX, daxPaint(own));
  });
  return guides(measures.join("\n\n"));
}

/** A note above a measure, in lines no longer than the code. */
export function daxNote(note = ""): string {
  let out = "";
  let line = "--";
  for (const word of note.split(" ").filter(Boolean)) {
    if (line.length + word.length > 48) {
      out += `${line}\n`;
      line = "--";
    }
    line += ` ${word}`;
  }
  return note ? `${out}${line}\n` : "";
}
