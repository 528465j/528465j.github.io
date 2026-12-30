// Why the page is worth opening. First the sums a consultant would do without it, then every product it covers on any day.
import { patch } from "../lib/html.ts";
import { PLANS, PRODUCTS, dayOf, longDate } from "./data.ts";
import type { State } from "./demo.ts";
import { CHOICES, filtered, sorted, statusOn, type Reading } from "./model.ts";
import { savingSum } from "./semantic.ts";
import { offersOn } from "./sent.ts";
import { BUSINESS, CONSUMER, MOBILE, NBN, PHONES, capital, money, said } from "./talk.ts";

/** The day the page opens on. Five offers are on for business mobile plans, as on the masked page. */
export const DAY = dayOf("2026-08-24");

export interface Customer {
  who: number;
  product: number;
  /** What brings them in. */
  asks: string;
}
/** Four people, each with offers written at least three ways. */
export const CUSTOMERS: Customer[] = [
  { who: BUSINESS, product: MOBILE, asks: "A café owner wants mobile plans for the business." },
  { who: CONSUMER, product: NBN, asks: "A family has moved house, and wants an nbn plan." },
  { who: CONSUMER, product: PHONES, asks: "Someone has dropped their phone, and wants a new one." },
  { who: CONSUMER, product: MOBILE, asks: "A student wants a mobile plan." },
];
/** The offers one of them can choose from, in the order the page opens in. */
export const choicesOf = (c: Customer): Reading[] => sorted(filtered({ ...c, plan: -1, status: "Active" }, DAY), "before", false);
export const bestOf = (rows: Reading[], by: "total" | "saves" = "total"): Reading => rows.reduce((a, b) => (b[by] > a[by] ? b : a));
/** For each offer: what it takes off a month, what is left to pay, and what that comes to. */
export const sums = (rows: Reading[]): number => 3 * rows.length;
const kinds = (rows: Reading[]): number => new Set(rows.map((r) => r.kind)).size;
/** The one with the largest number written on it, which is the one most people pick. */
export const loudest = (rows: Reading[]): Reading => rows.reduce((a, b) => (b.amount > a.amount ? b : a));

/** The sums are out: from the start, and again once the visitor has picked. */
const open = (s: State): boolean => s.guess !== "?";
const hush = '<span class="hush" aria-hidden="true">?</span>';

export function why(s: State): string {
  const rows = choicesOf(CUSTOMERS[s.customer]);
  const best = bestOf(rows);
  const done = open(s);
  const body = rows
    .map((r) => {
      const [top, yours] = [done && r === best, done && r.code === s.guess];
      const out = (big: string, small: string): string => (done ? `<b>${big}</b><small>${small}</small>` : hush);
      const choose = done ? (yours ? '<span class="yours">Your pick</span>' : top ? '<span class="yours yours--best">Saves the most</span>' : "") : `<button type="button" class="btn btn--small" data-k="b" data-set="${patch({ guess: r.code })}" data-clock="stop" aria-label="This one: ${r.what}, on ${PLANS[r.plan].name}">This one</button>`;
      return (
        `<tr data-k="${r.code}" class="${[top ? "best" : "", yours ? "guess" : ""].join(" ").trim()}"><th scope="row">${r.what}<small>${PLANS[r.plan].name}, ${money(r.before)} a month</small></th>` +
        `<td class="q-saves" data-name="Off a month">${out(money(r.saves), savingSum(r))}</td><td class="q-after" data-name="They pay">${out(money(r.after), `${money(r.before)} − ${money(r.saves)}`)}</td>` +
        `<td class="q-total" data-name="Saved in all">${done ? `<b>${money(r.total)}</b><small>${money(r.saves)} × ${r.months}</small><i class="bar" style="--p:${((100 * r.total) / best.total).toFixed(0)}%"></i>` : hush}</td><td class="q-pick">${choose}</td></tr>`
      );
    })
    .join("");
  return (
    `<table class="quiz${done ? "" : " quiz--open"}" data-k="quiz"><thead><tr><th scope="col">The offer, as it is written</th><th scope="col">Off a month</th><th scope="col">They pay</th><th scope="col">Saved in all</th><th scope="col"><span class="sr">${done ? "How it compares" : "Your pick"}</span></th></tr></thead><tbody>${body}</tbody></table>`
  );
}

/** While presenting, the quiz and the board each take the whole screen, so each has its own words and a way to the other. */
export const whySide = (s: State): string =>
  s.board
    ? `<div class="for-quiz" data-k="fq">${quizSide(s)}</div><div class="for-board" data-k="fb"><h3 data-k="h">Any product, either customer</h3><p data-k="p">Press any of them to open it on the page.</p><div class="go" data-k="go"><button type="button" class="btn btn--main" data-set="${patch({ board: false })}">Back to the customers</button></div></div>`
    : quizSide(s);

function quizSide(s: State): string {
  const { asks } = CUSTOMERS[s.customer];
  const rows = choicesOf(CUSTOMERS[s.customer]);
  const best = bestOf(rows);
  const guess = rows.find((r) => r.code === s.guess);
  const written = `${capital(said(rows.length))} offers, written ${said(kinds(rows))} ways.`;
  const took = s.took ? ` It took you ${s.took === 1 ? "1 second" : `${s.took} seconds`}, with the customer waiting.` : "";
  const next = `<button type="button" class="btn" data-k="next" data-set="${patch({ customer: (s.customer + 1) % CUSTOMERS.length, guess: "?", took: 0 })}" data-clock="start">Another customer</button>`;
  if (!open(s))
    return (
      `<h3 data-k="h">Which one saves them the most?</h3><p data-k="p">${asks} ${written} Pick one, the way you would with the customer in front of you.</p><p data-k="p2">No calculator. They didn’t bring one either.</p>` +
      `<div class="btns needs-js" data-k="b"><button type="button" class="btn btn--main" data-k="show" data-set="${patch({ guess: "", took: 0 })}">Show the page</button></div>`
    );
  const louder = bestOf(rows, "saves");
  const verdict = !guess
    ? `${asks} ${written} To find the best one, somebody has to do ${sums(rows)} sums while they wait. The page has done them before anyone asks.`
    : guess === best
      ? `Right: it saves ${money(best.total)} in all.${took} The page had it on top before the customer finished asking.`
      : `It saves ${money(guess.total)} in all. “${best.what}” saves ${money(best.total)}.${took}`;
  const lesson = louder !== best ? `“${louder.what}” takes off the most each month, but it stops after ${louder.months}. That is easy to miss at the counter.` : loudest(rows) !== best ? `“${loudest(rows).what}” has the biggest number on it, and it isn’t the best one.` : "";
  const see = { part: "dashboard", ...CUSTOMERS[s.customer], plan: -1, status: "Active", sort: "total", down: true, look: "total", offer: "", day: DAY, cut: 100, stop: 0, fault: "", talk: 2 } as Partial<State> & Partial<Customer>;
  delete see.asks;
  return (
    `<h3 data-k="h">${guess ? (guess === best ? "You got it." : "Not that one.") : `${capital(said(sums(rows)))} sums, before anyone asks`}</h3><p data-k="p">${verdict}</p>${lesson ? `<p data-k="p2">${lesson}</p>` : ""}` +
    `<div class="btns needs-js" data-k="b">${guess ? next : `<button type="button" class="btn btn--main" data-k="try" data-set="${patch({ guess: "?", took: 0 })}" data-clock="start">Try it without the page</button>${next}`}</div>` +
    `<a class="more-link" data-k="see" data-go="dashboard" href="#dashboard" data-set="${patch(see)}">See it on the page</a>` +
    `<button type="button" class="btn btn--small present-only" data-k="all" data-set="${patch({ board: true })}">Every product at once</button>`
  );
}

// ---------- Every product, for both kinds of customer ----------

interface Cell {
  rows: Reading[];
  next?: number;
}
export function coverage(s: State): Cell[][] {
  const list = offersOn(s);
  return PRODUCTS.map((_, product) =>
    [CONSUMER, BUSINESS].map((who) => {
      const rows = filtered({ who, product, plan: -1, status: "Active" }, s.day, { list });
      const next = filtered({ who, product, plan: -1, status: "" }, s.day, { list }).filter((r) => statusOn(r, s.day) === "Upcoming").map((r) => r.starts);
      return { rows, next: next.length ? Math.min(...next) : undefined };
    }),
  );
}

export function board(s: State): string {
  const cells = coverage(s);
  const on = filtered({ who: -1, product: -1, plan: -1, status: "Active" }, s.day, { list: offersOn(s) });
  const soon = on.filter((r) => r.days! <= 7).length;
  const body = cells
    .map((pair, product) => {
      const tds = pair
        .map(({ rows, next }, who) => {
          const set = patch({ part: "dashboard", who, product, plan: -1, status: "Active", sort: "total", down: true, look: "total", offer: "", cut: 100, talk: -1 });
          const sr = (words: string): string => `<span class="sr">${words}</span>`;
          const inside = rows.length
            ? `<b>${rows.length}${sr(" on, saving")}</b><span class="pips" aria-hidden="true">${rows.map(() => "<i></i>").join("")}</span><small>up to ${money(bestOf(rows).total)}</small>`
            : `<b>0${sr(" on,")}</b><small>${next ? `next on ${longDate(next)}` : "none to come"}</small>`;
          return `<td><a class="${rows.length ? "" : "nil"}" href="#dashboard" data-go="dashboard" data-set="${set}">${sr(`${PRODUCTS[product]}, ${CHOICES[who]}: `)}${inside}${sr(". Open it on the page")}</a></td>`;
        })
        .join("");
      return `<tr data-k="${product}"><th scope="row">${PRODUCTS[product]}</th>${tds}</tr>`;
    })
    .join("");
  return (
    `<div class="nine cover"${s.board ? " data-nine" : ""} data-k="board"><div class="cover__grid"><h3>${capital(said(PRODUCTS.length))} products, two kinds of customer, one page</h3>` +
    `<div class="cover__top"><p data-k="n"><b>${longDate(s.day)}.</b> ${on.length} offers are on, and ${soon} of them end within a week. Two slicers get to any of them.</p><button type="button" class="btn btn--small needs-js" data-k="play" data-play>${s.play ? "Stop" : "Play the quarter"}</button></div>` +
    `<table><thead><tr><th scope="col"><span class="sr">Product</span></th><th scope="col">${CHOICES[CONSUMER]}</th><th scope="col">${CHOICES[BUSINESS]}</th></tr></thead><tbody>${body}</tbody></table>` +
    `<p class="key" data-k="key"><span><i class="pip"></i>One offer that is on. Press any of them to open it on the page.</span></p></div>` +
    `<section class="real" data-k="real"><h3>What the real page did</h3><div class="beat" role="img" aria-label="KPIs exceeded by about 16%"><span class="beat__goal">KPI</span><i></i><b>about 16%</b></div>` +
    `<p>It helped consultants exceed their KPIs by about <b>16%</b>, and sped up frontline deal conversations.</p><p>I then coached consultants to use it in live customer conversations.</p></section></div>`
  );
}

/** Times a pick: from the moment the sums are hidden to the moment one is chosen. */
export function clock(change: (set: Partial<State>) => void): void {
  let from = 0;
  document.addEventListener("click", (e) => {
    const hand = (e.target as Element).closest<HTMLElement>("[data-clock]")?.dataset.clock;
    if (hand === "start") from = performance.now();
    if (hand !== "stop" || !from) return;
    // Somebody who went for a coffee isn’t told how long it took
    const seconds = Math.max(1, Math.round((performance.now() - from) / 1000));
    from = 0;
    change({ took: seconds <= 180 ? seconds : 0 });
  });
}
