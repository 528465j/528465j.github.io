// The words beside the working copy: what the page is for, how the open column is worked out, and what the date does to it.
import { esc, patch } from "../lib/html.ts";
import { COLUMNS, LOOKS, columnOf } from "./columns.ts";
import { longDate } from "./data.ts";
import { tally } from "./day.ts";
import type { State } from "./demo.ts";
import { FABRIC, MODEL, SOURCES, arrived, mine } from "./sent.ts";
import { capital, said } from "./talk.ts";

export const pick = (key: string, label: string, options: [number | string, string][], now: number | string): string =>
  `<label class="needs-js" data-k="l-${key}"><span>${label}</span> <select data-k="s-${key}" data-bind="${key}">${options.map(([v, name]) => `<option value="${v}"${v === now ? " selected" : ""}>${name}</option>`).join("")}</select></label>`;

/** Where the code behind something lives: its DAX in the model, or the SQL that lets it through. */
export function codeLink(s: State, label = "Its code"): string {
  const { measure } = LOOKS[s.look];
  const set = measure || s.look === "status" ? { stop: MODEL, fault: "" } : { stop: FABRIC, fault: "", tab: "offers", ran: "" };
  return `<a class="btn btn--small" data-k="go-flow" data-go="flow" href="#flow" data-set="${patch(set)}">${label}</a>`;
}
/** “Column 8 of 10”, or where else on the page it stands. */
export const placeOf = (s: State): string => {
  const c = columnOf(s.look);
  return c ? `Column ${COLUMNS.indexOf(c) + 1} of ${COLUMNS.length}` : s.look === "today" ? "Behind Status and Days Remaining" : "Above the table";
};

function dates(s: State): string {
  const n = tally(s);
  const crossed = n.Active === 1 ? "The marker crosses one of them, so it is on" : `The marker crosses ${said(n.Active)} of them, so ${said(n.Active)} are on`;
  const over = n.Ended ? `${capital(said(n.Ended))} ${n.Ended === 1 ? "has" : "have"} ended` : "None has ended";
  const next = n.Upcoming ? `${said(n.Upcoming)} ${n.Upcoming === 1 ? "is" : "are"} still to come` : "none is still to come";
  return `Each line above the tape is one offer, from its first day to its last. ${crossed}. ${over}, and ${next}.`;
}

export function dashboardSide(s: State): string {
  // Mostly the real page on show: its values are masked, so the made-up ones stay out of the words beside it.
  const real = s.cut < 50 && s.real.length > 0;
  const own = arrived(s) && !real;
  const { name, how } = LOOKS[s.look];
  return (
    `<div class="lead" data-k="lead"><h3 data-k="h">${real ? "The real page, masked" : "One page, one conversation"}</h3>` +
    `<p data-k="p">${real ? "This is the page as I built it, with its products, codes, prices and dates masked. The working copy follows it slicer for slicer and column for column." : "Each column answers something a customer asks. Press a question, or any heading in the table."}</p>` +
    (own ? `<p data-k="own" class="note">${mine(s).code}, the offer you wrote, is in here too. <button type="button" class="undo" data-set="${patch({ stop: SOURCES, fault: "", offer: "" })}">Take it out</button></p>` : "") +
    `<div class="btns needs-js" data-k="walk"><button type="button" class="btn btn--main" data-k="b-walk" data-step="1">Walk through it</button></div></div>` +
    `<div class="behind" data-k="behind"><p class="behind__ask"><small>${placeOf(s)}</small> ${esc(name)}</p><p data-k="how">${esc(how)}</p>` +
    `<div class="btns"><a class="btn btn--small" data-k="go-model" data-go="model" href="#model">Its tables</a>${codeLink(s)}</div></div>` +
    `<div class="behind behind--date" data-k="date"><p class="behind__ask">${s.play ? "The quarter, day by day" : `Today is ${longDate(s.day)}`}</p><p data-k="n">${dates(s)}</p>` +
    `<div class="btns needs-js"><button type="button" class="btn btn--small" data-k="b-play" data-play>${s.play ? "Stop" : "Play the quarter"}</button></div></div>`
  );
}
