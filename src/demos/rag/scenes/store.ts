// Stage 4. A chunk becomes 384 numbers, the two go into one small file with its labels, and the files fill three Azure Blob containers.
import { esc } from "../../lib/html.ts";
import { cls, nth } from "../../lib/run.ts";
import type { State } from "../demo.ts";
import { KINDS, type Kind } from "../extract.ts";
import { grid } from "../ink.ts";
import { VECTORS, WIDE, answers, pageAt, shelf, told } from "../assistant.ts";
import { chunks } from "../model.ts";
import { asked, choose, setting, tile, type Scene } from "./common.ts";

const LIB = shelf(setting({ formal: 0 }));
const ALL = chunks(setting({ formal: 0 }));
/** Which of its guide's chunks this is, from 1. */
const part = (i: number): number => i - ALL.findIndex((c) => c[0] === pageAt(LIB, i).at[0]) + 1;
/** The name of a container, and of the blob that a chunk is kept in. */
export const container = (kind: Kind): string => KINDS.find(([k]) => k === kind)![1].toLowerCase();
export const blob = (i: number): string => `${pageAt(LIB, i).title.toLowerCase().replaceAll(" ", "-")}-${String(part(i)).padStart(2, "0")}.json`;
/** The blob that is open: the one the visitor picked, or the one with the answer. */
function open(s: State): number {
  if (s.blob >= 0) return s.blob;
  const { now } = answers({ old: 0, grown: 0 }, s.need);
  const held = now ? ALL.map(([a, b]) => Math.max(0, Math.min(b, now[1]) - Math.max(a, now[0]) + 1)) : ALL.map((_, i) => +(pageAt(LIB, i).title === "Travel pass"));
  return held.indexOf(Math.max(...held));
}

export const store: Scene = {
  stop: "Store",
  title: "Turned into numbers, and filed in Azure",
  when: [0, 2],
  tally: () => `${KINDS.length} containers`,
  beats: [1700, 2800, 3000, 3400],
  mine: "Vector embeddings, stored in Azure Blob Storage",
  copy: () => `${ALL.length} blobs in ${KINDS.length} containers, drawn here. The numbers are real, from all-MiniLM-L6-v2`,
  words: () => [
    `An embedding model reads each chunk and writes ${WIDE} numbers for what it means. That row of numbers is its vector. Chunks about similar things get similar numbers.`,
    "The chunk, its labels and its vector are saved together as one small file, called a blob. The blobs go into Azure Blob containers, one for each kind of guide.",
  ],
  tries: (s) => choose("blob", "Open another blob", open(s), ALL.map((_, value) => ({ value, name: `${value + 1}. ${blob(value)}` }))),
  draw: (s, beat) => {
    const i = open(s);
    const page = pageAt(LIB, i);
    const { text } = told(setting(s), s.need, i);
    const unit = Math.sqrt(VECTORS[i].reduce((n, x) => n + x * x, 0));
    const numbers = Array.from(VECTORS[i], (x) => (x / unit).toFixed(3));
    const few = numbers.slice(0, 2).join(", ");
    const rain = `<p class="digits" aria-hidden="true">${numbers.slice(0, 96).map((x) => `<span>${x}</span>`).join("")}</p>`;
    const line = (key: string, value: string, n: number): string => `<span data-k="${key}" ${nth(n)}>  <b>"${key}"</b>: ${value}</span>`;
    const json =
      `<span data-k="a" ${nth(0)}>{</span>` +
      [["guide", `"${page.title}"`], ["kind", `"${page.doc.kind}"`], ["owner", `"${page.doc.owner}"`], ["updated", `"${page.doc.updated}"`], ["text", `"${esc(text.split(" ").slice(0, 7).join(" "))} …"`], ["vector", `[${few}, … ${WIDE} numbers]`]]
        .map(([key, value], n, all) => line(key, value + (n < all.length - 1 ? "," : ""), n + 1))
        .join("") +
      `<span data-k="z" ${nth(7)}>}</span>`;
    const box = ([kind, title]: [Kind, string]): string => {
      const own = ALL.flatMap((_, c) => (pageAt(LIB, c).doc.kind === kind ? [c] : []));
      const inside = beat > 2 ? own.map((c) => (s.whole ? tile(c, c === i ? "is-on" : "is-pale") : tile(c, c === i ? "is-on" : "is-pale", ` aria-pressed="${c === i}" aria-label="Chunk ${c + 1}, ${pageAt(LIB, c).title}" data-set='${JSON.stringify({ auto: false, beat: 99, blob: c })}'`, "button"))).join("") : "";
      return `<li class="${cls("box", kind === page.doc.kind && beat > 2 && "is-open")}" data-k="${kind}"><p><code>${title.toLowerCase()}</code> <em data-k="n${beat > 2}">${beat > 2 ? own.length : 0}</em></p><div class="box__in" data-k="in">${inside}</div></li>`;
    };
    const queue = `<div class="queue" data-k="queue">${beat < 3 ? ALL.map((_, c) => tile(c, c === i ? "is-on" : "is-pale")).join("") : '<span class="needs-js" data-k="hint">Press a number to open its blob.</span>'}</div>`;
    return (
      `<div class="${cls("store", beat === 1 && "is-turning", beat === 2 && "is-filed", beat === 3 && "is-filling")}" data-k="store">${asked(s)}<div class="press" data-k="press">` +
      `<section class="press__chunk" data-k="c"><p>${tile(i, "is-on").replace(/ data-fly="[^"]*"/, "")} <b>${page.title}</b></p><p class="press__text">${esc(text)}</p></section>` +
      `<section class="press__code" data-k="v${i}"><p>Embedding model</p>${beat > 0 ? `<div data-k="g">${grid(VECTORS[i])}${beat === 1 ? rain : ""}</div>` : '<div class="is-empty" data-k="e"></div>'}</section>` +
      `<section class="${cls("press__blob", beat < 2 && "is-empty")}" data-k="b${i}"><p>${beat > 1 ? `<code>${container(page.doc.kind)} / ${blob(i)}</code>` : "&nbsp;"}</p><pre data-k="json">${beat > 1 ? json : ""}</pre></section></div>` +
      `<div class="azure" data-k="azure"><p data-k="name"><b>Azure Blob Storage</b></p>${queue}<ol class="boxes" data-k="boxes">${KINDS.map(box).join("")}</ol></div></div>`
    );
  },
};
