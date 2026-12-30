// What each measure gives in one filter: some months, and one person or everyone. Null is a DAX blank.
import { STARS, type Survey } from "./data.ts";
import type { MeasureName } from "./measures.ts";
import { change, mean, needed, path, score, stars, swing, tally } from "./model.ts";

export function valueOf(name: MeasureName, months: readonly number[], who?: number, sent?: Survey): number | null {
  const t = tally(months, who, sent);
  const line = (): number[] => path(months, who, sent).map(([, v]) => v);
  const target = /to reach (\d) stars$/.exec(name)?.[1];
  if (target) return needed(t, STARS.find(([n]) => n === +target)![1]) || null;
  switch (name) {
    case "Volume":
      return t.n || null;
    case "Number of Advocates":
      return t.a;
    case "Number of Passives":
      return t.p;
    case "Number of Detractors":
      return t.d;
    case "Score":
      return score(t);
    case "Score (%)":
      return score(t) ?? 0;
    case "Stars":
      return stars(score(t) ?? 0) || null;
    case "Store Average Score":
      return score(tally(months, undefined, sent));
    case "Trend": {
      const ends = [months[0], months.at(-1)!].map((m) => tally([m], who, sent).n);
      return ends.some(Boolean) ? change(months, who, sent) : null;
    }
    case "Avg Score":
      return mean(line());
    case "Volatility":
      return swing(line());
    case "Advocates required":
      // With no star rating chosen, the target is the highest one.
      return needed(t, STARS.at(-1)![1]) || null;
    default:
      return null;
  }
}
/** As the report writes it: whole numbers, one decimal place where a number isn’t whole, and nothing for a blank. */
export const written = (v: number | null): string => (v === null ? "Blank" : (Number.isInteger(v) ? String(v) : v.toFixed(1)).replace("-", "−"));
