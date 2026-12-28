// Every demo, for the build. The browser loads only the one on the page.
import type { CheckSet } from "./lib/checks.ts";
import type { Demo } from "./lib/types.ts";
import type { DemoId } from "./registry.ts";
import * as agents from "./agents/index.ts";
import * as cloud from "./cloud/index.ts";
import * as ga4 from "./ga4/index.ts";
import * as health from "./health/index.ts";
import * as market from "./market/index.ts";
import * as revenue from "./revenue/index.ts";
import * as melanoma from "./melanoma/index.ts";
import * as nps from "./nps/index.ts";
import * as pricing from "./pricing/index.ts";
import * as rag from "./rag/index.ts";
import * as sales from "./sales/index.ts";
import * as segments from "./segments/index.ts";
import * as sql from "./sql/index.ts";
import * as srp from "./srp/index.ts";
import * as vergence from "./vergence/index.ts";
import * as wgan from "./wgan/index.ts";

export const all: Record<DemoId, { demo: Demo; checks: CheckSet }> = { ga4, vergence, cloud, nps, sales, pricing, sql, segments, health, melanoma, srp, wgan, rag, market, revenue, agents };
