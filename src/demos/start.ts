// Starts every demo on the page. The browser loads only the ones it finds.
import { mount } from "./lib/frame.ts";
import { wireChecks, wireCode } from "./lib/lab.ts";
import { wireParts } from "./lib/parts.ts";
import { stand } from "./lib/present.ts";

const load: Record<string, () => Promise<any>> = {
  ga4: () => import("./ga4/index.ts"),
  vergence: () => import("./vergence/index.ts"),
  cloud: () => import("./cloud/index.ts"),
  nps: () => import("./nps/index.ts"),
  sales: () => import("./sales/index.ts"),
  pricing: () => import("./pricing/index.ts"),
  sql: () => import("./sql/index.ts"),
  segments: () => import("./segments/index.ts"),
  health: () => import("./health/index.ts"),
  melanoma: () => import("./melanoma/index.ts"),
  srp: () => import("./srp/index.ts"),
  wgan: () => import("./wgan/index.ts"),
  rag: () => import("./rag/index.ts"),
  market: () => import("./market/index.ts"),
  revenue: () => import("./revenue/index.ts"),
  agents: () => import("./agents/index.ts"),
};
for (const stage of document.querySelectorAll<HTMLElement>("[data-demo]")) {
  load[stage.dataset.demo!]().then(({ demo, lab, checks, wire }) => {
    const live = mount(stage, demo, JSON.parse(stage.dataset.start || "{}"));
    stage.dataset.ready = "";
    if (stage.dataset.mini !== undefined) return;
    if (demo.parts) wireParts(stage, live);
    stand(stage, live);
    const code = document.querySelector<HTMLElement>("[data-code]");
    if (code) wireCode(code, live, lab);
    const list = document.querySelector<HTMLElement>("[data-checks]");
    if (list && checks) wireChecks(list, checks);
    wire?.(live);
  });
}
