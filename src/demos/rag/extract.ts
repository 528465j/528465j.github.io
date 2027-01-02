// The first two jobs. Extract: four crowded places, each in its own format, are read for the guides inside them.
// Clean: copies and old versions are set aside, and every guide that stays gets the same labels.
// The phone company is made up, and so is every word of its guides. The rules were written for this page.
import sources from "./sources.json" with { type: "json" };

export type Kind = "Product" | "Policy" | "Procedure";
export const KINDS: [Kind, string][] = [["Product", "Products"], ["Policy", "Policies"], ["Procedure", "Procedures"]];
export type PlaceId = "portal" | "manual" | "prices" | "drive";

export interface Doc {
  title: string;
  text: string;
  kind: Kind;
  owner: string;
  /** When it last changed, as 2026-11-03. */
  updated: string;
}
export interface Guide extends Doc {
  /** Its number, in the order the places are read. */
  i: number;
  place: PlaceId;
  /** Why it was set aside, and the guide that is kept in its place. */
  aside?: "copy" | "old";
  by?: number;
}
/** A piece of a raw source: part of a guide, or something to leave behind. */
export interface Block {
  /** Where it sits: a menu, a notice, a cell, a heading. */
  at: string;
  text: string;
  as: "title" | "words" | "label" | "junk";
  /** The guide that it is part of. */
  guide?: number;
}
export interface Place {
  id: PlaceId;
  name: string;
  /** Its format, and what the reader for that format does. */
  format: string;
  rule: string;
  blocks: Block[];
  /** How many words it holds, and how many of them are in guides. */
  words: number;
  kept: number;
}

const MONTHS = "JanFebMarAprMayJunJulAugSepOctNovDec";
/** 14/10/2026, 3.11.26 and 3 Nov 2026 all become a year, a month and a day. */
function dated(said: string): string {
  if (/^\d{4}-/.test(said)) return said;
  const [day, m, y] = said.split(/[/. ]/);
  const month = /\d/.test(m) ? +m : MONTHS.indexOf(m) / 3 + 1;
  return [+y < 100 ? 2000 + +y : y, month, day].map((n) => String(n).padStart(2, "0")).join("-");
}
const capital = (words: string): string => words[0].toUpperCase() + words.slice(1).toLowerCase();
const kindOf = (said: string): Kind => (/^pol/i.test(said) ? "Policy" : /^proc/i.test(said) ? "Procedure" : "Product");
const plain = (html: string): string => html.replace(/<[^>]+>/g, "").replaceAll("&gt;", ">").trim();

type Found = Omit<Guide, "i" | "place">;
const guides: Guide[] = [];
/** Every format ends up here: the same five parts, written the same way. */
function keep(place: PlaceId, raw: Record<keyof Doc, string>): number {
  const made: Found = {
    title: raw.title === raw.title.toUpperCase() ? raw.title[0] + raw.title.slice(1).toLowerCase().replace(/^d /, "D ") : raw.title,
    text: raw.text.replace(/\s+/g, " ").replaceAll("'", "’").trim(),
    kind: kindOf(raw.kind),
    owner: capital(raw.owner),
    updated: dated(raw.updated),
  };
  return guides.push({ ...made, i: guides.length, place }) - 1;
}

/** A web page: keep each guide. Leave the menus, the notices, the polls and the footers. */
function portal(html: string): Block[] {
  const blocks: Block[] = [];
  const split = (at: string, text: string): void => plain(text).split(" | ").forEach((t) => blocks.push({ at, text: t, as: "junk" }));
  for (const [, tag, attrs, inside] of html.matchAll(/<(header|nav|aside|footer|h1|div|article)([^>]*)>([^]*?)<\/\1>/g)) {
    if (tag !== "article") {
      if (tag === "aside") blocks.push({ at: "aside", text: plain(inside), as: "junk" });
      else split(/class="(\w+)"/.exec(attrs)?.[1] ?? tag, inside);
      continue;
    }
    const part = (name: string): string => new RegExp(`<${name}>([^]*?)</${name}>`).exec(inside)![1];
    const text = [...inside.matchAll(/<p>([^]*?)<\/p>/g)].map((m) => m[1]);
    const [, owner, updated] = /Owner: (.+) \| Updated (.+)/.exec(part("small"))!;
    const guide = keep("portal", { title: part("h2"), text: text.join(" "), kind: /guide (\w+)/.exec(attrs)![1], owner, updated });
    blocks.push({ at: "h2", text: part("h2"), as: "title", guide });
    text.forEach((t) => blocks.push({ at: "p", text: t, as: "words", guide }));
    blocks.push({ at: "small", text: part("small"), as: "label", guide }, { at: "menu", text: part("menu"), as: "junk", guide });
  }
  return blocks;
}

/** A PDF: drop the running headers and the page numbers, and join the broken lines. */
function manual(text: string): Block[] {
  const blocks: Block[] = [];
  for (const [, head, body, foot] of text.matchAll(/(RETAIL POLICY MANUAL.*)\n\n([^]+?)\n\n(Page \d+ of \d+)/g)) {
    blocks.push({ at: "head", text: head.replace(/ {2,}/g, " | "), as: "junk" });
    for (const part of body.split("\n\n")) {
      const found = /^([\d.]+) (.+)\n([^]+)\n(\w+)\. Approved by (.+) on (.+)\.$/.exec(part);
      if (!found) {
        part.split(/\n(?=\d|App)/).forEach((t, i) => blocks.push({ at: i || !/^[CV]/.test(t) ? "line" : "h2", text: t.replaceAll("\n", " "), as: "junk" }));
        continue;
      }
      const [, no, title, words, kind, owner, updated] = found;
      const guide = keep("manual", { title, text: words, kind, owner, updated });
      blocks.push({ at: "no", text: no, as: "junk", guide }, { at: "h2", text: title, as: "title", guide }, { at: "p", text: words.replaceAll("\n", " "), as: "words", guide });
      blocks.push({ at: "small", text: `${kind}. Approved by ${owner} on ${updated}.`, as: "label", guide });
    }
    blocks.push({ at: "foot", text: foot, as: "junk" });
  }
  return blocks;
}

const cells = (line: string): string[] => [...line.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((m) => m[2] ?? m[1]).slice(0, 8);
/** A spreadsheet: keep the rows that have notes for staff. Drop the codes and the campaigns. */
function prices(csv: string): Block[] {
  const [heads, ...rows] = csv.split("\n").map(cells);
  const blocks: Block[] = heads.map((text) => ({ at: "th", text, as: "junk" }));
  for (const row of rows) {
    const [, title, , text, , kind, owner, updated] = row;
    const guide = text ? keep("prices", { title, text, kind, owner, updated }) : undefined;
    row.forEach((cell, n) => blocks.push({ at: "td", text: cell, as: guide === undefined || [0, 2, 4].includes(n) ? "junk" : n === 1 ? "title" : n === 3 ? "words" : "label", guide }));
  }
  return blocks;
}

/** A folder: open the text files that hold a guide, and skip the photos, the rosters and the rest. */
function drive(listing: string): Block[] {
  const blocks: Block[] = [];
  for (const file of listing.split(/^== /m).filter(Boolean)) {
    const [name, note, title, ...rest] = file.trim().split("\n");
    if (!title) {
      blocks.push({ at: "file", text: name, as: "junk" });
      continue;
    }
    const [kind, owner, updated] = rest.at(-1)!.slice(1, -1).split(" / ");
    const lines = rest.slice(0, -1).map((t) => t.slice(2));
    const guide = keep("drive", { title, text: lines.join(" "), kind, owner, updated });
    blocks.push({ at: "file", text: name, as: "junk", guide }, { at: "note", text: note, as: "junk", guide }, { at: "h2", text: title, as: "title", guide });
    lines.forEach((text) => blocks.push({ at: "li", text, as: "words", guide }));
    blocks.push({ at: "small", text: rest.at(-1)!, as: "label", guide });
  }
  return blocks;
}

const many = (blocks: Block[]): number => blocks.reduce((n, b) => n + b.text.split(/\s+/).filter((w) => /\w/.test(w)).length, 0);
const place = (id: PlaceId, name: string, format: string, rule: string, blocks: Block[]): Place => ({ id, name, format, rule, blocks, words: many(blocks), kept: many(blocks.filter((b) => b.as === "words" || b.as === "title")) });
/** Read in this order. It is the order the guides are numbered in and, where two say the same, the first one is kept. */
export const PLACES: Place[] = [
  place("prices", "Price book", "Spreadsheet", "Keep the rows with notes for staff", prices(sources.prices)),
  place("portal", "Staff portal", "Web page", "Drop the menus, notices and polls", portal(sources.portal)),
  place("manual", "Policy manual", "PDF", "Drop page headers, join broken lines", manual(sources.manual)),
  place("drive", "Shared drive", "Folder", "Open the notes, skip the rest", drive(sources.drive)),
];

/** One page for each subject: the newest. Where two say the same, the first. */
export function judge(all: Guide[]): Guide[] {
  return all.map((g) => {
    const same = all.filter((x) => x.title === g.title);
    const newest = same.reduce((a, b) => (b.updated > a.updated && b.text !== a.text ? b : a));
    return g === newest ? g : { ...g, aside: g.text === newest.text ? "copy" : "old", by: newest.i };
  });
}
const order = (a: Guide, b: Guide): number => KINDS.findIndex(([k]) => k === a.kind) - KINDS.findIndex(([k]) => k === b.kind) || (a.title < b.title ? -1 : 1);
/** Every guide that was lifted out, in the order it was found. */
export const GUIDES: Guide[] = judge(guides);
/** The ones that stay: products, policies and then procedures, each from A to Z. Last year's are in the same order. */
export const KEPT = GUIDES.filter((g) => !g.aside).sort(order);
export const OLD = GUIDES.filter((g) => g.aside === "old").sort(order);
export const COPIES = GUIDES.filter((g) => g.aside === "copy");
