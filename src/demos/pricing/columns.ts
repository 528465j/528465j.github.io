// The ten columns of the page in the order of the real one, and three things that aren’t columns. Each answers something a customer asks.
import type { MeasureName } from "./measures.ts";
import type { Field } from "./model.ts";

/** What can be traced through the model: a column, the time stamp, the banner, or the date they count from. */
export type Look = Field | "stamp" | "banner" | "today";

export interface Column {
  id: Field;
  /** Word for word as the masked picture has it. */
  name: string;
  /** Where it starts on the page and how wide it is, out of 1,920. */
  x: number;
  w: number;
  /** Which way round it is most use first. */
  down?: boolean;
}
export const COLUMNS: Column[] = [
  { id: "status", name: "Status", x: 18, w: 116 },
  { id: "code", name: "Code", x: 134, w: 176 },
  { id: "plan", name: "Plan/Class", x: 310, w: 299 },
  { id: "what", name: "Description", x: 609, w: 374 },
  { id: "before", name: "Pre-promo price (Mo)", x: 983, w: 179 },
  { id: "after", name: "Post-promo price (Mo)", x: 1162, w: 163 },
  { id: "saves", name: "Savings (Mo)", x: 1325, w: 130, down: true },
  { id: "total", name: "Savings (Tot)", x: 1455, w: 122, down: true },
  { id: "ends", name: "Offer End Date", x: 1577, w: 157 },
  { id: "days", name: "Days Remaining", x: 1734, w: 136 },
];
export const columnOf = (id: Look): Column | undefined => COLUMNS.find((c) => c.id === id);

/** How each one is worked out. A column read as it stands names its place in the model. The others name their measure. */
export const LOOKS: Record<Look, { name: string; how: string; reads?: string; measure?: MeasureName }> = {
  status: { name: "Status", how: "Compares the offer’s two dates with today, as the list loads. A slicer can’t hold a measure, so this one has to be a column.", reads: "Offers[Status]" },
  code: { name: "Code", how: "Read straight from the offer list. It is what a consultant puts on the order.", reads: "Offers[Code]" },
  plan: { name: "Plan/Class", how: "The plan, or the class of a device. It ties an offer to one price in the price list.", reads: "Plans[Plan/Class]" },
  what: { name: "Description", how: "The offer in its own words, read straight from the list.", reads: "Offers[Description]" },
  before: { name: "Pre-promo price (Mo)", how: "What the plan costs without an offer. It comes from the price list, so two offers on one plan always start from the same price.", measure: "Pre-promo price (Mo)" },
  after: { name: "Post-promo price (Mo)", how: "The normal price, less what the offer takes off each month.", measure: "Post-promo price (Mo)" },
  saves: { name: "Savings (Mo)", how: "Offers are written four ways: dollars off, a percentage, a credit or a set price. This turns all of them into dollars a month.", measure: "Savings (Mo)" },
  total: { name: "Savings (Tot)", how: "The monthly saving, times the months it runs. It often puts a different offer on top.", measure: "Savings (Tot)" },
  ends: { name: "Offer End Date", how: "The last day it can be used, read straight from the list.", reads: "Offers[Offer End Date]" },
  days: { name: "Days Remaining", how: "Counted from today each time the page opens, so it is right even when a refresh is late.", measure: "Days Remaining" },
  stamp: { name: "Last updated", how: "When the list last loaded. Status is only as fresh as this.", measure: "Last updated" },
  banner: { name: "The banner", how: "The real one has a line that is masked. In this copy it counts what ends within a week.", measure: "Ending soon" },
  today: { name: "Today", how: "The date in Sydney. The Power BI service runs on UTC, so TODAY() would still say yesterday when a store opens.", measure: "Today" },
};
