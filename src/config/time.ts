import { count } from "../demos/lib/html.ts";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** “Apr 2026” as a number of months, or nothing for “present”. */
const month = (when: string): number => {
  const [name, year] = when.split(" ");
  return 12 * Number(year) + MONTHS.indexOf(name);
};

/**
 * How long a role lasted, from its dates: “Oct 2024 to Apr 2026” is 1 year 7 months.
 * The first and the last month both count, which is how LinkedIn counts them. A role that goes on has no length yet.
 */
export function lasted(dates: string): string {
  const [from, to] = dates.split(" to ").map(month);
  const months = to - from + 1;
  if (!(months > 0)) return "";
  const [years, rest] = [Math.floor(months / 12), months % 12];
  return [years && count(years, "year"), rest && count(rest, "month")].filter(Boolean).join(" ");
}
