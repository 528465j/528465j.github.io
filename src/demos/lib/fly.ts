// Things that carry on from one picture to the next glide there. Each is known by the name in its data-fly.

/** Whether this visitor is happy with things that move. */
export const moves = (): boolean => !matchMedia("(prefers-reduced-motion: reduce)").matches;

const going = new WeakMap<Element, Animation>();
const named = (stage: HTMLElement): HTMLElement[] => [...stage.querySelectorAll<HTMLElement>("[data-fly]")].filter((el) => el.dataset.fly);

/** Notes where everything is now. Call what it returns once the new picture is drawn. */
export function lift(stage: HTMLElement): () => void {
  if (!moves()) return () => {};
  const was = new Map<string, DOMRect>();
  for (const el of named(stage)) {
    const box = el.getBoundingClientRect();
    if (box.width) was.set(el.dataset.fly!, box);
  }
  return () => {
    const all = named(stage);
    for (const el of all) going.get(el)?.cancel();
    const places = all.map((el) => el.getBoundingClientRect());
    all.forEach((el, i) => {
      const a = was.get(el.dataset.fly!);
      const b = places[i];
      if (!a || !b.width) return;
      const [x, y, wide, tall] = [a.left - b.left, a.top - b.top, a.width / b.width, a.height / b.height];
      if (Math.abs(x) < 1 && Math.abs(y) < 1 && Math.abs(wide - 1) < 0.03 && Math.abs(tall - 1) < 0.03) return;
      // A crowd sets off one after another, but never so slowly that the last is late
      const delay = Math.min(260, 6 * (+el.style.getPropertyValue("--i") || 0));
      going.set(
        el,
        el.animate([{ transform: `translate(${x}px, ${y}px) scale(${wide}, ${tall})`, transformOrigin: "0 0" }, { transform: "none", transformOrigin: "0 0" }], { duration: 760, delay, easing: "cubic-bezier(0.25, 0.7, 0.2, 1)", fill: "backwards" }),
      );
    });
  };
}
