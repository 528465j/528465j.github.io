// Present mode: only the demo, in larger type, driven by the arrow keys or a clicker.
// An interview link carries the running order, so the end of one demo leads to the next.
import { DEMOS, demoFor } from "../registry.ts";
import type { Mounted } from "./frame.ts";

const html = document.documentElement;

export function stand(stage: HTMLElement, live: Mounted): void {
  const query = new URLSearchParams(location.search);
  const order = (query.get("show") ?? "").split(",").filter((id) => demoFor(id));
  const at = order.indexOf(stage.dataset.demo!);
  const link = (id: string | undefined): string => {
    const d = id && demoFor(id);
    return d ? `/projects/${d.slug}/?present&show=${order.join(",")}` : "";
  };
  const onward = stage.querySelector<HTMLAnchorElement>("[data-onward]");
  const next = at >= 0 ? order[at + 1] : undefined;
  if (onward && next) {
    onward.hidden = false;
    onward.href = link(next);
    onward.textContent = `Next: ${demoFor(next)!.name}`;
    // Fetch the next page now, so moving on never waits for the network.
    document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href: link(next) }));
  }

  const on = (): void => {
    html.classList.add("present");
    if (!/^#step-/.test(location.hash)) live.toStep(1);
    else live.redraw();
    scrollTo(0, 0);
    stage.querySelector<HTMLElement>('[data-k="b-next"]')?.focus({ preventScroll: true });
  };
  const off = (): void => {
    html.classList.remove("present");
    if (query.has("present")) history.replaceState(null, "", location.pathname + location.hash);
    live.redraw();
    document.querySelector<HTMLElement>("[data-present]")?.focus();
  };
  document.querySelector("[data-present]")?.addEventListener("click", on);
  stage.querySelector("[data-leave]")?.addEventListener("click", off);
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && html.classList.contains("present")) off();
  });
  stage.addEventListener("demo:past", (e) => {
    const to = link(order[at + (e as CustomEvent<number>).detail]);
    if (at >= 0 && to) location.assign(to);
  });
  if (query.has("present")) on();
}

export { DEMOS };
