// Things that carry on from one picture to the next glide there. Each is known by the name in its data-fly.
// One that takes on a whole new shape is marked data-rigid: it travels from the middle of its old place, and isn’t stretched.
// What stands on a data-raft goes along at once when the raft is pushed aside, and glides only to another place on it.
// One that is part of something that moves by itself is marked data-held: it glides in from another picture, and is then left alone.

/** Whether this visitor is happy with things that move. */
export const moves = (): boolean => !matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Place {
  name: string;
  box: DOMRect;
  raft: Element | null;
}
const going = new WeakMap<Element, Animation>();
const named = (stage: HTMLElement): HTMLElement[] => [...stage.querySelectorAll<HTMLElement>("[data-fly]")].filter((el) => el.dataset.fly);

/** Notes where everything is now. Call what it returns once the new picture is drawn. */
export function lift(stage: HTMLElement): () => void {
  if (!moves()) return () => {};
  const own = new Map<Element, Place>();
  const was = new Map<string, Place>();
  for (const el of named(stage)) {
    const at = { name: el.dataset.fly!, box: el.getBoundingClientRect(), raft: el.closest("[data-raft]") };
    if (at.box.width) was.set(at.name, at), own.set(el, at);
  }
  const rafts = new Map([...stage.querySelectorAll("[data-raft]")].map((raft) => [raft, raft.getBoundingClientRect()]));
  return () => {
    const all = named(stage);
    for (const el of all) going.get(el)?.cancel();
    const places = all.map((el) => el.getBoundingClientRect());
    const pushed = new Map([...rafts].map(([raft, old]) => {
      const now = raft.getBoundingClientRect();
      return [raft, [now.left - old.left, now.top - old.top]];
    }));
    all.forEach((el, i) => {
      // It comes from where it was itself. If it is new here, it comes from where its namesake was.
      const mine = own.get(el);
      const from = mine?.name === el.dataset.fly ? mine : was.get(el.dataset.fly!);
      const b = places[i];
      if (!from || !b.width || (mine && "held" in el.dataset)) return;
      const a = from.box;
      const [right, down] = (from.raft?.contains(el) && pushed.get(from.raft)) || [0, 0];
      const rigid = "rigid" in el.dataset;
      const [wide, tall] = rigid ? [1, 1] : [a.width / b.width, a.height / b.height];
      const [x, y] = [a.left + right - b.left + (rigid ? (a.width - b.width) / 2 : 0), a.top + down - b.top + (rigid ? (a.height - b.height) / 2 : 0)];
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
