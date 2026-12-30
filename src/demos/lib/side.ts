// The words beside the sheet: a guided step, an answer to a panel question, or free exploration.
import { esc, patch } from "./html.ts";
import type { BaseState, Demo, View } from "./types.ts";

const button = (key: string, label: string, attrs: string, main = false): string =>
  `<button type="button" class="btn${main ? " btn--main" : ""}" data-k="b-${key}" ${attrs}>${esc(label)}</button>`;

/** Keeps a word such as K-means or cut-off on one line. */
const whole = (html: string): string => html.replace(/\b(?:[A-Z]-[a-z]+|cut-off)/g, '<span class="tie">$&</span>');

/** The words for a guided step or a panel question. Empty while the visitor explores. */
export function guide<S extends BaseState>(demo: Demo<S>, state: S, h = "h2"): string {
  const n = demo.steps.length;
  if (state.ask) {
    const q = demo.questions[state.ask - 1];
    return (
      `<${h} data-k="h">${esc(q.q)}</${h}><p data-k="p0">${whole(esc(q.a))}</p>` +
      `<div class="go" data-k="go">${button("back", "Back to the demo", `data-set="${patch({ ask: 0 })}"`, true)}</div>`
    );
  }
  if (state.step) {
    const s = demo.steps[state.step - 1];
    const marks = demo.steps.map((_, i) => `<i${i < state.step ? ' class="on"' : ""}></i>`).join("");
    const last = state.step === n;
    return (
      `<div class="prog" data-k="prog" role="img" aria-label="Step ${state.step} of ${n}">${marks}</div>` +
      `<${h} data-k="h">${esc(s.title)}</${h}><p data-k="p0">${whole(s.text(state))}</p>` +
      `<div class="go" data-k="go">${button("next", last ? "Try it yourself" : "Next", `data-step="${last ? "free" : state.step + 1}"`, true)}` +
      `${button("prev", "Back", `data-step="${state.step - 1}"`)}</div>`
    );
  }
  return "";
}

export function sideHtml<S extends BaseState>(demo: Demo<S>, state: S, view: View): string {
  const words = guide(demo, state);
  if (words) return words;
  const breaks = demo.breaks.map((b) => button(b.id, b.label, `data-break="${b.id}"`)).join("");
  return (
    `<h2 data-k="h">${esc(view.title)}</h2>` +
    (view.text ?? []).map((t, i) => `<p data-k="p${i}">${whole(t)}</p>`).join("") +
    button("walk", "Walk through it", 'data-step="1"', true) +
    `<h3 data-k="h3">${esc(demo.breaksTitle ?? "Try to break it")}</h3><div class="go" data-k="go">${breaks}${button("reset", "Reset", "data-reset")}</div>`
  );
}
