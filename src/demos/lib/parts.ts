// A longer page in several parts: the tape that moves between them, and a note beside the pointer.
import { presenting, type Mounted } from "./frame.ts";

export function wireParts(stage: HTMLElement, live: Mounted): void {
  const bar = stage.querySelector<HTMLElement>(".parts")!;
  const links = [...bar.querySelectorAll<HTMLAnchorElement>("a")];
  const acts = [...stage.querySelectorAll<HTMLElement>(".act")];

  /** Moves the red line to where the reader is, and names that part. */
  const where = (): void => {
    const line = bar.getBoundingClientRect().bottom + 1;
    let i = 0;
    let along = 0;
    if (presenting()) i = acts.findIndex((a) => a.id === live.get().part);
    else {
      acts.forEach((a, n) => a.getBoundingClientRect().top <= line + 60 && (i = n));
      const box = acts[i].getBoundingClientRect();
      along = Math.min(0.97, Math.max(0, (line - box.top) / box.height));
    }
    bar.style.setProperty("--at", ((i + along) / acts.length).toFixed(4));
    links.forEach((a, n) => (n === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  };
  addEventListener("scroll", where, { passive: true });
  stage.addEventListener("demo:draw", where);
  where();

  // A link to a part scrolls there. While presenting, the part takes the screen instead.
  stage.addEventListener("click", (e) => {
    const go = (e.target as Element).closest<HTMLElement>("[data-go]");
    if (!go || !presenting()) return;
    e.preventDefault();
    live.change({ part: go.dataset.go, ask: 0 });
    scrollTo(0, 0);
  });

  // Every part follows the same selection, so several change at once. Only the one in use is read out.
  stage.addEventListener("focusin", (e) => {
    const here = (e.target as Element).closest(".act");
    for (const a of acts) a.querySelector(".act__side")!.setAttribute("aria-live", a === here ? "polite" : "off");
  });

  const tip = stage.querySelector<HTMLElement>('[data-r="tip"]')!;
  stage.addEventListener("pointermove", (e) => {
    const on = e.pointerType === "touch" ? null : (e.target as Element).closest<HTMLElement>("[data-tip]");
    tip.hidden = !on;
    if (!on) return;
    const [big, small = ""] = on.dataset.tip!.split("|");
    tip.replaceChildren(Object.assign(document.createElement("b"), { textContent: big }), small);
    const box = stage.getBoundingClientRect();
    tip.style.top = `${e.clientY - box.top + 18}px`;
    tip.style.left = `${Math.min(box.width - tip.offsetWidth - 8, e.clientX - box.left + 14)}px`;
  });
  stage.addEventListener("pointerleave", () => (tip.hidden = true));
}
