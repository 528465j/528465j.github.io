// Runs a demo that the build has already drawn. The page is complete before this loads.
import { lift } from "./fly.ts";
import { tie } from "./html.ts";
import { morph } from "./morph.ts";
import { sideHtml } from "./side.ts";
import { tapeHtml } from "./tape.ts";
import type { BaseState, Demo, Size } from "./types.ts";

const html = document.documentElement;
export const presenting = (): boolean => html.classList.contains("present");

/** On paper a chart is wide and low, and its words match the words around it. */
const PAPER: Size = { w: 820, h: 250, text: 14.5, track: 857, present: false };

export interface Mounted<S = any> {
  get: () => S;
  /** Opens a step and brings its part into view, unless told to leave the page where it is. */
  toStep: (n: number, still?: boolean) => void;
  /** Brings the part that is on show into view. */
  show: () => void;
  /** Changes the state as a visitor would. It leaves the guided steps unless told not to. */
  change: (set: Partial<S>, leave?: boolean) => void;
  redraw: () => void;
}

export function mount<S extends BaseState>(stage: HTMLElement, demo: Demo<S>, start: Partial<S> = {}): Mounted<S> {
  const part = (name: string) => stage.querySelector<HTMLElement>(`[data-r="${name}"]`);
  const first: S = { ...demo.initial, ...start };
  const guided = !!part("side") || !!demo.parts;
  let state: S = { ...first };
  let holding = false;

  const size = (): Size => {
    const svg = (part("sheet") ?? stage).querySelector("svg[data-chart]");
    const track = stage.querySelector(".tape__track")?.clientWidth || 1396;
    const text = svg ? parseFloat(getComputedStyle(svg).fontSize) : 14.5;
    return { w: Math.round(svg?.clientWidth || 820), h: Math.round(svg?.clientHeight || 430), text, track, present: presenting() };
  };

  function draw(): void {
    const room = size();
    render(room);
    // New words beside the sheet can leave the chart more or less room. Draw it again to fit.
    const now = size();
    if (Math.abs(now.w - room.w) > 1 || Math.abs(now.h - room.h) > 1 || now.text !== room.text || now.track !== room.track) render(now);
    stage.dispatchEvent(new CustomEvent("demo:draw", { detail: { step: state.step, ask: state.ask }, bubbles: true }));
  }

  function render(room: Size): void {
    const land = demo.flies && !stage.classList.contains("is-paper") ? lift(stage) : null;
    const v = demo.view(state, room);
    const put = (name: string, text: string | undefined) => {
      const el = part(name);
      if (el && text !== undefined) morph(el, text);
    };
    put("say", tie(v.say ?? ""));
    put("work", v.work ?? "");
    if (v.tape) put("tape", tapeHtml(v.tape));
    put("sheet", v.sheet ?? "");
    put("key", v.key ?? "");
    if (part("side")) put("side", sideHtml(demo, state, v));
    for (const [name, text] of Object.entries(v.parts ?? {})) put(name, text);
    if (state.part) for (const act of stage.querySelectorAll(".act")) act.toggleAttribute("data-on", act.id === state.part);
    put("opts", state.step || state.ask ? "" : (v.opts ?? ""));
    if (v.table) put("table", v.table);
    stage.classList.toggle("is-held", holding);
    placeFlags();
    land?.();
  }

  /** Any change made by hand leaves the guided steps but keeps what is on screen. */
  function change(set: Partial<S>, leave = true): void {
    state = { ...state, ...set };
    if (leave && state.step) {
      state.step = 0;
      address(0);
    }
    draw();
  }

  function address(n: number): void {
    if (!guided) return;
    try {
      history.replaceState(null, "", n ? `#step-${n}` : location.pathname + location.search);
    } catch {
      // Some viewers block this. The demo works without it.
    }
  }

  function toStep(n: number, still = false): void {
    const step = demo.steps[n - 1];
    const kept = Object.fromEntries((step?.keep ?? []).map((k) => [k, state[k]]));
    state = step ? { ...first, ...kept, ...step.set, step: n, ask: 0 } : { ...first, step: 0, ask: 0 };
    address(step ? n : 0);
    draw();
    if (step && !still) show();
  }

  /** On a page with several parts, brings the one on show into view, from its controls down if it marks them. */
  function show(): void {
    const seat = demo.parts && !presenting() && stage.querySelector(`#${state.part}`);
    if (!seat) return;
    const top = seat.querySelector("[data-top]") ?? seat;
    // Nothing moves when all of it can be seen already
    const under = parseFloat(getComputedStyle(html).getPropertyValue("--menu")) || 0;
    if (top.getBoundingClientRect().top < under || seat.getBoundingClientRect().bottom > innerHeight) top.scrollIntoView();
  }

  /** A question the panel is likely to ask, with the demo set to show the answer. */
  function ask(n: number): void {
    const q = demo.questions[n - 1];
    if (q) change({ ...(q.set ?? {}), step: 0, ask: n } as Partial<S>, false);
  }

  /** Two flags can meet. Measure them and slide them apart, keeping both on the page. */
  function placeFlags(): void {
    const track = stage.querySelector<HTMLElement>(".tape__track");
    const flags = [...stage.querySelectorAll<HTMLElement>(".tape__flag")];
    if (!track || !flags.length) return;
    const box = track.getBoundingClientRect();
    // The navigator's tab has the left margin, so a flag stops beside it
    const tab = document.querySelector<HTMLElement>(".pull")?.offsetWidth ?? 0;
    const lowest = tab + 4 - box.left;
    const highest = html.clientWidth - 4 - box.left;
    const at = flags.map((f) => +f.style.getPropertyValue("--at") * box.width);
    const wide = flags.map((f) => f.offsetWidth);
    const left = at.map((x, i) => {
      const outward = i === 0 && flags.length > 1 ? x + 1.5 - wide[i] : flags.length > 1 ? x - 1.5 : x - wide[i] / 2;
      return Math.min(highest - wide[i], Math.max(lowest, outward));
    });
    if (flags.length > 1) {
      const inside = at[1] - at[0] > wide[0] + wide[1] + 24;
      if (inside) {
        left[0] = at[0] - 1.5;
        left[1] = at[1] + 1.5 - wide[1];
      } else if (left[1] < left[0] + wide[0] + 4) {
        if (at[0] - wide[0] < lowest + 4) left[1] = left[0] + wide[0] + 4;
        else left[0] = left[1] - wide[0] - 4;
      }
    }
    flags.forEach((f, i) => (f.style.transform = `translateX(${(left[i] - at[i]).toFixed(1)}px)`));
  }

  stage.addEventListener("click", (e) => {
    const t = (e.target as Element).closest<HTMLElement>("[data-set],[data-step],[data-break],[data-reset],[data-ask]");
    if (!t || !stage.contains(t)) return;
    if (t.dataset.ask) return ask(+t.dataset.ask);
    if (t.dataset.set) return change(JSON.parse(t.dataset.set), false);
    if (t.dataset.step) {
      if (t.dataset.step === "free") change({ step: 0 } as Partial<S>);
      else toStep(+t.dataset.step);
      // The button that was pressed can be gone. The keyboard goes to the one in its place.
      const near = (state.part && stage.querySelector(`#${state.part} .act__side`)) || stage;
      if (document.activeElement === document.body) near.querySelector<HTMLElement>('[data-k="b-next"], [data-k="b-walk"], button')?.focus({ preventScroll: true });
      return;
    }
    if (t.dataset.break) {
      const b = demo.breaks.find((x) => x.id === t.dataset.break)!;
      state = { ...first, chip: state.chip, ...b.set, step: 0, ask: 0 };
      return draw();
    }
    if (t.dataset.reset !== undefined) toStep(0);
  });

  stage.addEventListener("input", (e) => {
    const t = e.target as HTMLInputElement;
    if (t.dataset.pull) return change(demo.pull(state, t.dataset.pull, +t.value));
    if (!t.dataset.bind) return;
    if (t.type === "number" && t.value === "") return;
    let value: string | number = t.value;
    if (t.type === "number" || t.type === "range") value = Math.min(+t.max || Infinity, Math.max(+t.min || 0, +value));
    // A list's values are text on the page, but a demo counts its rows in numbers.
    else if (/^-?\d+$/.test(value)) value = +value;
    // Some choices come with a change of their own, and are no reason to leave the guided steps
    const along = t.dataset.with && JSON.parse(t.dataset.with);
    change({ [t.dataset.bind]: value, ...along } as Partial<S>, !along);
  });

  // Drag the stretch between two handles.
  stage.addEventListener("pointerdown", (e) => {
    const t = e.target as HTMLElement;
    if (t.dataset.pull) {
      holding = true;
      return;
    }
    if (t.dataset.grab === undefined) return;
    const track = t.parentElement!;
    const [a, b] = [...track.querySelectorAll<HTMLInputElement>("input[data-pull]")];
    const x0 = e.clientX;
    const from = +a.value;
    const wide = +b.value - from;
    const span = +a.max - +a.min;
    const per = track.clientWidth / span;
    t.setPointerCapture(e.pointerId);
    holding = true;
    const move = (m: PointerEvent) => {
      const to = Math.min(+a.max - wide, Math.max(+a.min, from + Math.round((m.clientX - x0) / per)));
      if (to === +a.value) return;
      const both = { ...demo.pull(state, "stretch", to) };
      change(both);
    };
    const drop = () => {
      holding = false;
      t.removeEventListener("pointermove", move);
      draw();
    };
    t.addEventListener("pointermove", move);
    t.addEventListener("lostpointercapture", drop, { once: true });
  });
  const release = () => {
    if (holding) {
      holding = false;
      stage.classList.remove("is-held");
    }
  };
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);

  // Press or hover near a mark on a chart.
  const nearest = (e: PointerEvent | MouseEvent): SVGGElement | null => {
    const inside = (e.target as Element).closest<SVGGElement>("[data-pick]");
    if (inside) return inside;
    let best: SVGGElement | null = null;
    let d = 30;
    for (const g of stage.querySelectorAll<SVGGElement>("[data-pick]")) {
      const c = g.firstElementChild!.getBoundingClientRect();
      const q = Math.hypot(c.left + c.width / 2 - e.clientX, c.top + c.height / 2 - e.clientY);
      if (q < d) {
        d = q;
        best = g;
      }
    }
    return best;
  };
  const sheet = part("sheet");
  sheet?.addEventListener("click", (e) => {
    if (state.step || !sheet.querySelector("[data-pick]")) return;
    const g = nearest(e);
    if (g) change({ pick: +g.dataset.pick! === (state as any).pick ? -1 : +g.dataset.pick! } as unknown as Partial<S>);
  });
  const tip = part("tip");
  if (sheet && tip) {
    sheet.addEventListener("pointermove", (e) => {
      const g = e.pointerType === "touch" ? null : nearest(e);
      tip.hidden = !g;
      if (!g) return;
      const [big, ...rest] = g.dataset.tip!.split("|");
      tip.replaceChildren(Object.assign(document.createElement("b"), { textContent: big }), ...rest.flatMap((r) => [r, document.createElement("br")]).slice(0, -1));
      const box = tip.parentElement!.getBoundingClientRect();
      tip.style.top = `${e.clientY - box.top + 16}px`;
      tip.style.left = `${Math.min(box.width - tip.offsetWidth - 8, e.clientX - box.left + 14)}px`;
    });
    sheet.addEventListener("pointerleave", () => (tip.hidden = true));
  }

  const n = guided ? +(/^#step-(\d+)$/.exec(location.hash)?.[1] ?? 0) : 0;
  if (n && demo.steps[n - 1]) toStep(n);
  else draw();
  // A second pass once the web font is in, because flags and labels are measured.
  document.fonts?.ready.then(draw);
  // Nothing glides to its place for the paper: Safari would print it on the way there.
  addEventListener("beforeprint", () => {
    stage.classList.add("is-paper");
    render({ ...PAPER, h: demo.paper ?? PAPER.h });
  });
  addEventListener("afterprint", () => {
    draw();
    requestAnimationFrame(() => stage.classList.remove("is-paper"));
  });
  let width = 0;
  new ResizeObserver(() => {
    const w = stage.clientWidth;
    if (w === width) return;
    width = w;
    draw();
  }).observe(stage);

  if (guided) keys(stage, demo, { get: () => state, toStep, change, ask, reset: () => toStep(presenting() ? 1 : 0) });
  return { get: () => state, toStep, show, change, redraw: draw };
}

interface Reach<S> {
  get: () => S;
  toStep: (n: number) => void;
  change: (set: Partial<S>, leave?: boolean) => void;
  ask: (n: number) => void;
  reset: () => void;
}

/** Arrow keys (and a presentation clicker) move through the steps. R starts again. Numbers open a question. */
function keys<S extends BaseState>(stage: HTMLElement, demo: Demo<S>, at: Reach<S>): void {
  addEventListener("keydown", (e) => {
    const t = e.target as Element;
    if (e.ctrlKey || e.metaKey || e.altKey || t.matches?.("input,select,textarea,pre")) return;
    const s = at.get();
    if (!presenting() && !s.step) return;
    const last = demo.steps.length;
    const forward = e.key === "ArrowRight" || e.key === "PageDown";
    const back = e.key === "ArrowLeft" || e.key === "PageUp";
    if (forward || back) {
      e.preventDefault();
      if (s.ask) return at.change({ ask: 0 } as Partial<S>, false);
      if (forward) {
        if (!s.step) stage.dispatchEvent(new CustomEvent("demo:past", { bubbles: true, detail: 1 }));
        else if (s.step === last) at.change({ step: 0 } as Partial<S>);
        else at.toStep(s.step + 1);
      } else if (!s.step) at.toStep(last);
      else if (s.step === 1) stage.dispatchEvent(new CustomEvent("demo:past", { bubbles: true, detail: -1 }));
      else at.toStep(s.step - 1);
    }
    if (e.key === "r" || e.key === "R") at.reset();
    if (presenting() && /^[1-9]$/.test(e.key)) at.ask(+e.key);
  });
}
