// The demonstration at the top of the page: one question from a shop counter, and everything that had to happen for its
// answer, in eight stages. The phone company is made up. The search runs on the page, and what is written is a recording.
// Each picture builds up in beats, so that it can play. With no script, or with motion turned off, each one is drawn finished.
import { button, cls, playButton } from "../lib/run.ts";
import type { State } from "./demo.ts";
import { answer } from "./scenes/answer.ts";
import { chunk } from "./scenes/chunk.ts";
import { clean } from "./scenes/clean.ts";
import { extract } from "./scenes/extract.ts";
import type { Scene } from "./scenes/common.ts";
import { find } from "./scenes/find.ts";
import { improve } from "./scenes/improve.ts";
import { learn } from "./scenes/learn.ts";
import { store } from "./scenes/store.ts";

export const SCENES: Scene[] = [extract, clean, chunk, store, find, answer, improve, learn];

export const last = (n: number): number => SCENES[n - 1].beats.length - 1;
/** The beat to draw: a finished picture stays on its last one. */
export const now = (s: State, n = s.scene): number => Math.min(s.beat, last(n));

/** A loop: along the bottom from the old sources to the answer, and back over the top with what nobody could answer. */
const PARTS: [stops: number, when: string, more: string][] = [[4, "Once", ", before anyone asks"], [2, "Each question", ""], [2, "Each review", ""]];
export function rail(s: State): string {
  const beat = now(s);
  const n = s.whole ? SCENES.length : s.scene;
  const done = beat / Math.max(1, last(s.scene));
  const home = n === SCENES.length && done === 1;
  const at = home ? 1 : (n - 0.5 + 0.86 * done) / SCENES.length;
  const stops = SCENES.map((x, i) => {
    const past = i + 1 < n || (i + 1 === n && done === 1);
    return `<li data-k="s${i}" class="${cls(i + 1 === n && "is-now", past && "is-past")}"><button type="button" data-step="${i + 1}"${i + 1 === n ? ' aria-current="step"' : ""}><i></i><b>${x.stop}</b><small>${past ? x.tally(s) : "&nbsp;"}</small></button></li>`;
  }).join("");
  const going = s.auto && !s.held;
  const fresh = !s.step && s.scene === 1 && !s.auto;
  return (
    playButton(s, going, going ? "Pause" : s.held ? "Carry on" : fresh ? "Play it from the start" : "Run it from the start", fresh) +
    `<div class="way" data-k="way" style="--at:${at.toFixed(4)};--back:${home ? 1 : 0}"><p class="way__back" data-k="back"><span><i>What nobody could answer goes </i>back to the start</span></p>` +
    `<i class="loop" data-k="l0"></i><i class="loop loop--on" data-k="l1"></i><i class="loop loop--back" data-k="l2"></i>` +
    `<p class="way__when" data-k="when">${PARTS.map(([many, when, more]) => `<span style="flex:${many}">${when}<i>${more}</i></span>`).join("")}</p><ol data-k="ol">${stops}</ol></div>`
  );
}

/** The words, what can be tried, and the way on. */
export function beside(s: State): string {
  const n = s.scene;
  const x = SCENES[n - 1];
  const beat = now(s);
  const words = x.words(s).map((t, i) => `<p data-k="p${n}${i}"${beat < x.when[i] ? ' class="is-later"' : ""}>${t}</p>`).join("");
  const on = button("next", n < SCENES.length ? `Next: ${SCENES[n].stop}` : "On to the test of the search", `data-step="${n + 1}"`, s.step > 0 || n === SCENES.length);
  const back = n > 1 ? button("prev", "Back", `data-step="${n - 1}"`) : "";
  return `<h3 data-k="h${n}">${x.title}</h3><div class="words" data-k="words">${words}</div><div class="acts" data-k="acts">${x.tries?.(s, beat) ?? ""}<div class="go" data-k="go">${on}${back}</div></div>`;
}

/** One stage's picture. Under it: what that step was at Telstra, and what it is here. */
function scene(s: State, n: number): string {
  const x = SCENES[n - 1];
  return (
    `<div class="${cls("scene", `scene--${n}`, s.held && "is-stopped")}" data-k="scene${n}"${s.whole && n > 1 ? " data-later" : ""}>` +
    (s.whole ? `<div class="scene__words"><p><b>${n}. ${x.title}</b></p>${x.words({ ...s, scene: n }).map((t) => `<p>${t}</p>`).join("")}</div>` : "") +
    x.draw({ ...s, scene: n }, now(s, n)) +
    `<dl class="both" data-k="both"><div><dt>My build at Telstra</dt><dd>${x.mine}</dd></div><div><dt>This copy</dt><dd data-k="copy">${x.copy(s)}</dd></div></dl></div>`
  );
}
/** The whole demonstration: the page as it is built holds all the pictures, and a script then keeps one. */
export const pictures = (s: State): string => (s.whole ? SCENES.map((_, i) => scene(s, i + 1)).join("") : scene(s, s.scene));
