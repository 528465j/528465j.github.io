// Stage 1. Four crowded sources in their own words, and the guides that are lifted out of them.
import { esc, num } from "../../lib/html.ts";
import { cls, nth, pick, tries } from "../../lib/run.ts";
import type { State } from "../demo.ts";
import { GUIDES, PLACES, type Block, type Place, type PlaceId } from "../extract.ts";
import { asked, big, marked, rule, sentences, type Scene } from "./common.ts";

const ALL = PLACES.reduce((n, p) => n + p.words, 0);
const IN_GUIDES = PLACES.reduce((n, p) => n + p.kept, 0);
/** The order they stand in on the wall. */
const WALL: PlaceId[] = ["portal", "manual", "prices", "drive"];
const place = (id: PlaceId): Place => PLACES.find((p) => p.id === id)!;

/** What is drawn of one source: which words to pick out, and whether its guides are still in it. */
interface Look {
  lines: string[];
  home?: string;
  flies: boolean;
}
const piece = (b: Block, look: Look, tag = "span"): string => {
  const own = b.guide !== undefined && GUIDES[b.guide].aside !== "old" && GUIDES[b.guide].title === look.home;
  const fly = b.as === "title" && look.flies ? ` data-fly="g:${b.guide}"` : "";
  return `<${tag} class="is-${b.as} at-${b.at}"${fly}>${b.as === "words" && own ? marked(b.text, look.lines) : esc(b.text)}</${tag}>`;
};
const run = (blocks: Block[], look: Look, tag?: string): string => blocks.map((b) => piece(b, look, tag)).join(" ");
/** The blocks of each guide, in order, with what stands between two guides in a group of its own. */
function groups(blocks: Block[]): Block[][] {
  const all: Block[][] = [];
  for (const b of blocks) {
    const last = all.at(-1);
    if (last && last[0].guide === b.guide && b.guide !== undefined) last.push(b);
    else all.push([b]);
  }
  return all;
}
const held = (blocks: Block[], inside: string, tag = "div"): string => (blocks[0].guide === undefined ? inside : `<${tag} class="is-guide" data-k="in${blocks[0].guide}">${inside}</${tag}>`);

/** Each source in its own shape: a web page, the pages of a PDF, a spreadsheet and a folder. */
const DRAWN: Record<PlaceId, (p: Place, look: Look) => string> = {
  portal({ blocks }, look) {
    const at = (...names: string[]): Block[] => blocks.filter((b) => names.includes(b.at) && b.guide === undefined);
    const guides = groups(blocks.filter((b) => b.guide !== undefined));
    return (
      `<p class="web__top">${run(at("header"), look)}</p><p class="web__news">${run(at("alert"), look)}</p>` +
      `<div class="web"><p class="web__nav">${run(at("nav"), look)}</p><div class="web__main"><p>${run(at("crumbs"), look)}</p>${run(at("h1"), look, "p")}<div class="web__guides">${guides.map((g) => held(g, g.map((b) => piece(b, look, b.at === "p" ? "p" : "span")).join(" "))).join("")}</div></div>` +
      `<div class="web__side">${run(at("aside"), look, "p")}</div></div><p class="web__foot">${run(at("footer"), look)}</p>`
    );
  },
  manual({ blocks }, look) {
    const pages: Block[][] = [];
    for (const b of blocks) b.at === "head" ? pages.push([b]) : pages.at(-1)!.push(b);
    return pages.map((page) => `<div class="leaf">${groups(page).map((g) => held(g, g.map((b) => piece(b, look, ["no", "h2"].includes(b.at) && b.guide !== undefined ? "span" : "p")).join(" "))).join("")}</div>`).join("");
  },
  prices({ blocks }, look) {
    const rows: Block[][] = [];
    blocks.forEach((b, i) => (i % 8 ? rows.at(-1)!.push(b) : rows.push([b])));
    return rows.map((row) => `<div class="${cls("line", row[0].guide !== undefined && "is-guide")}"${row[0].guide === undefined ? "" : ` data-k="in${row[0].guide}"`}>${row.map((b) => piece(b, look)).join("")}</div>`).join("");
  },
  drive({ blocks }, look) {
    return groups(blocks).map((g) => held(g, g.map((b) => piece(b, look, "p")).join(""))).join("");
  },
};

const source = (p: Place, look: Look): string => `<div class="src__page src__page--${p.id}">${DRAWN[p.id](p, look)}</div>`;

export const extract: Scene = {
  stop: "Extract",
  title: "Lift the guides out of the clutter",
  when: [0, 2],
  tally: () => `${GUIDES.length} guides`,
  beats: [3000, 2600, 3200, 3600],
  mine: "Large volumes of semi-structured and unstructured content, from several internal sources",
  copy: () => `Four made-up sources: a web page, a PDF, a spreadsheet and a folder`,
  words: (s) => {
    const own = rule(s.need);
    const long = own?.text.split(" ").length;
    return [
      `Staff had to search places like these by hand, with a customer waiting. They hold ${num(ALL)} words. ${long ? `The answer is ${long} of them.` : "Nobody has written the answer."}`,
      `Each format gets a reader of its own. It drops the menus, notices, page headers and codes, and lifts out ${GUIDES.length} guides. ${own ? "The rule that answers the question is in blue, from here to the end." : `That is ${num(IN_GUIDES)} words.`}`,
    ];
  },
  tries: (s) => tries("Look inside", [...WALL.map((id) => pick<State>(id, place(id).name, s.look === id, { look: s.look === id ? "" : id })), pick<State>("all", "All four", !s.look, { look: "" })].join("")),
  draw: (s, beat) => {
    const own = rule(s.need);
    const look: Look = { lines: own ? sentences(own.text) : [], home: own?.title, flies: beat < 3 };
    const open = s.look ? place(s.look) : undefined;
    const name = (p: Place): string => `<p class="src__name"><b>${p.name}</b> <small>${p.format}, ${num(p.words)} words</small></p>`;
    const wall = WALL.map(place)
      .map((p) => `<section class="src src--${p.id}" data-k="${p.id}"${beat > 1 ? ` data-fly="s:${p.id}"` : ""}>${name(p)}${source(p, look)}</section>`)
      .join("");
    const view = open
      ? `<div class="wall wall--one" data-k="open-${open.id}" tabindex="0" role="region" aria-label="${open.name}, as it was found">${name(open)}<p class="src__rule"><b>Its reader:</b> ${big(open.rule.toLowerCase().replace("pdf", "PDF"))}.</p>${source(open, { ...look, flies: false })}</div>`
      : `<div class="wall" data-k="wall" aria-hidden="true"><div class="wall__all" data-k="all">${wall}</div>${beat === 2 ? '<i class="scan" data-k="scan"></i>' : ""}</div>`;
    const tiles = GUIDES.map((g, n) => `<li data-k="g${n}" data-fly="g:${n}" data-rigid class="${cls("name", g.title === own?.title && "is-on")}" ${nth(2 * n)}>${g.title}</li>`);
    return (
      `<div class="${cls("extract", beat === 0 && "is-near", beat > 1 && "is-read", beat > 2 && "is-lifted")}" data-k="extract">${asked(s)}${view}` +
      `<div class="tray" data-k="tray"><p data-k="n${beat > 2}"><b>${beat > 2 ? GUIDES.length : 0}</b> ${beat > 2 ? "guides lifted out" : "guides so far"}</p><ul class="names" data-k="u">${beat > 2 ? tiles.join("") : ""}</ul></div></div>`
    );
  },
};
/** One crowded source on its own, for the top of the page: the staff portal, with the rule that answers a question picked out. */
export function crowded(need: number): { name: string; words: string; many: number; html: string } {
  const own = rule(need)!;
  const p = place("portal");
  return { name: p.name, words: num(p.words), many: own.text.split(" ").length, html: source(p, { lines: sentences(own.text), home: own.title, flies: false }) };
}
