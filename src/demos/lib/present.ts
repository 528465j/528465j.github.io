// Present mode: only the demo, in larger type, driven by the arrow keys or a clicker.
// An interview link carries the running order, so the end of one demo leads to the next.
import { demoFor } from "../registry.ts";
import { opening, showing } from "../walk.ts";
import type { Mounted } from "./frame.ts";

const html = document.documentElement;

export function stand(stage: HTMLElement, live: Mounted): void {
  const query = new URLSearchParams(location.search);
  const order = showing(query.get("show"));
  const at = order.indexOf(stage.dataset.demo!);
  /** The demo so many places along in the running order, or nothing. */
  const along = (by: number): string => (at < 0 ? "" : opening(order, at + by));
  const onward = stage.querySelector<HTMLAnchorElement>("[data-onward]");
  if (onward && along(1)) {
    onward.hidden = false;
    onward.href = along(1);
    onward.textContent = `Next: ${demoFor(order[at + 1])!.name}`;
    // Fetch the next page now, so moving on never waits for the network.
    document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href: along(1) }));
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
    const to = along((e as CustomEvent<number>).detail);
    if (to) location.assign(to);
  });
  if (query.has("present")) on();
}
