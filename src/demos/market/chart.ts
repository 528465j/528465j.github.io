// Every sale as a dot, with a tail as long as its wait to go on record, and the price on every date above the tape.
import { esc } from "../lib/html.ts";
import type { Size } from "../lib/types.ts";
import { DAYS, STARTS, TODAY, answer, book, date, known, report, sold, type Answer, type Ask } from "./model.ts";

export const money = (x: number): string => `$${Math.round(x).toLocaleString("en-AU")}`;
export type Use = "middle" | "average";

const [LOW, HIGH] = [575_000, 712_000];
const f = (n: number): string => n.toFixed(1);

export function sales(ask: Ask, by: number, use: Use, size: Size): string {
  const { w, h, text } = size;
  const [left, top, foot] = [text * 3.5, text * 1.3, text * 1.7];
  const x = (day: number): number => left + (day / (TODAY + 1)) * (w - left - 4);
  const y = (price: number): number => top + ((HIGH - price) / (HIGH - LOW)) * (h - top - foot);
  const [start, end] = [x(ask.day - ask.days + 0.5), x(ask.day + 0.5)];
  const inside = sold(ask);
  const used = new Set(known(ask, by).map((s) => s.id));
  const said = answer(known(ask, by));
  const price = said[use];
  const r = Math.max(4.5, text * 0.42);

  const grid = [600_000, 650_000, 700_000].map((p) => `<path class="gr" d="M${f(left)} ${f(y(p))}H${w}"/><text class="ax" x="0" y="${f(y(p) + text * 0.35)}">$${p / 1000}k</text>`).join("");
  const months = STARTS.slice(0, -1).map((m, i) => `<text class="ax" x="${f((x(m.day) + x(STARTS[i + 1].day)) / 2)}" y="${f(h - text * 0.35)}" text-anchor="middle">${m.name.slice(0, 3)}</text>`).join("");
  const marks = STARTS.slice(1, -1).map((m) => `<path class="gr" d="M${f(x(m.day))} ${f(h - foot)}v${f(text * 0.4)}"/>`).join("");
  const old = book(ask.typo).filter((s) => s.sold <= ask.day - ask.days);
  const dots =
    old.map((s) => `<circle class="old" cx="${f(x(s.sold + 0.5))}" cy="${f(Math.max(top, y(s.price)))}" r="${f(r * 0.6)}"/>`).join("") +
    inside
      .map((s) => {
        const high = s.price > HIGH;
        const [cx, cy] = [x(s.sold + 0.5), high ? top + r + 2 : y(s.price)];
        // A wait that runs past today is drawn up to the edge.
        const until = Math.min(x(s.recorded + 0.5), w);
        const kind = used.has(s.id) ? "used" : "late";
        return (
          `<g class="sale ${kind}"><path class="wait" d="M${f(cx)} ${f(cy)}H${f(until)}m0 -4v8"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}"/>` +
          `${high ? `<path class="up" d="M${f(cx)} ${f(cy - r - 2)}V${f(top - text)}m-4 5l4 -5l4 5"/><text class="tl" x="${f(cx - r - 6)}" y="${f(cy + text * 0.35)}" text-anchor="end">${money(s.price)}</text>` : ""}</g>`
        );
      })
      .join("");
  const over = price !== null && price > HIGH;
  const level = price === null ? "" : over
    ? `<text class="gw say-price" x="${f(start + 6)}" y="${f(top + text * 3.2)}">${money(price)}, off the top</text>`
    : `<path class="level-line" d="M${f(start)} ${f(y(price))}H${f(end)}"/><text class="gw say-price" x="${f(start + 5)}" y="${f(y(price) - text * 0.5)}">${money(price)}</text>`;
  const late = inside.length - used.size;
  const told = `Sales in the ${ask.days} days to ${date(ask.day)}: ${used.size} used, ${late} not on record yet. ${price === null ? "Too few for a price." : `The ${use} price is ${money(price)}.`}`;
  return (
    `<svg data-chart class="market" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(told)}">` +
    `<rect class="zone" x="${f(start)}" y="${f(top)}" width="${f(end - start)}" height="${f(h - top - foot)}"/>${grid}${months}${marks}${dots}${level}` +
    `<path class="tr" d="M${f(end)} ${f(top)}V${f(h - foot)}"/></svg>`
  );
}

const [BOTTOM, CEILING] = [612_000, 676_000];
/** The price on every date: as the report said it that day, and as today's records would say it. */
export function path(ask: Ask, by: number, use: Use, track: number, lift: number, at: (day: number) => number): string {
  const said = (day: number, seen: number): number | null => report({ ...ask, day }, seen)[use];
  const y = (price: number): number => Math.max(2, 24 + ((CEILING - price) / (CEILING - BOTTOM)) * (lift - 32));
  const line = (seen: (day: number) => number, cls: string): string => {
    const runs: string[][] = [[]];
    for (const day of DAYS) {
      const price = said(day, seen(day));
      if (price === null) runs.push([]);
      else runs.at(-1)!.push(`${f(at(day) * track)},${f(y(price))}`);
    }
    return runs.filter((r) => r.length > 1).map((r) => `<polyline class="${cls}" points="${r.join(" ")}"/>`).join("");
  };
  const now = said(ask.day, by);
  const spot = now === null ? "" : `<i class="now" data-k="now" style="left:${(100 * at(ask.day)).toFixed(2)}%;top:${f(y(now))}px"></i>`;
  const later = by > ask.day;
  return (
    `<div class="path-up scored" data-k="path"><svg data-k="lines" viewBox="0 0 ${track} ${lift}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${line(() => TODAY, later ? "" : "later")}${line((day) => day, later ? "later" : "")}</svg>${spot}` +
    `<span class="path-up__name path-up__two" data-k="name" style="${at(ask.day) < 0.5 ? "right" : "left"}:0"><u${later ? ' class="later"' : ""}></u>As reported that day <u${later ? "" : ' class="later"'}></u>With today’s records</span></div>`
  );
}

/** Every sale, and whether this report uses it. */
export function table(ask: Ask, by: number): string {
  const used = new Set(known(ask, by).map((s) => s.id));
  const why = (s: { id: number; sold: number }): string => (used.has(s.id) ? "Yes" : s.sold > ask.day ? "No, sold later" : s.sold <= ask.day - ask.days ? "No, too old" : "No, not on record yet");
  return (
    `<thead><tr><th scope="col">Sale</th><th scope="col">Sold</th><th scope="col">On record</th><th scope="col" class="n">Price</th><th scope="col">In this report</th></tr></thead>` +
    `<tbody>${book(ask.typo).map((s) => `<tr${used.has(s.id) ? ' class="on"' : ""}><th scope="row">${s.id}</th><td>${date(s.sold)}</td><td>${date(s.recorded)}</td><td class="n">${money(s.price)}</td><td>${why(s)}</td></tr>`).join("")}</tbody>`
  );
}
export const now = (ask: Ask, by: number, use: Use): { said: Answer; price: number | null } => {
  const said = report(ask, by);
  return { said, price: said[use] };
};
