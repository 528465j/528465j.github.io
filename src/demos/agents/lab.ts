import type { Lab } from "../lib/lab.ts";
import { read } from "./chart.ts";
import { people, type State } from "./demo.ts";
import { EARLIER, NOW, YEAR, claimsFor, figures } from "./model.ts";

export const lab: Lab<State> = {
  tables: (s) => [
    {
      name: "garden",
      columns: ["year text", "volunteers integer", "new_volunteers integer", "hours integer", "beds integer", "kilograms integer"],
      rows: [...EARLIER, { ...NOW, volunteers: people(s) }].map((y) => [y.year, y.volunteers, y.new_volunteers, y.hours, y.beds, y.kilograms]),
    },
    {
      name: "claims",
      columns: ["line integer", "words text", "measure text", "lowest real", "below real"],
      rows: claimsFor(s.exact).map((c) => [c.line, c.words.replace(/[{}]/g, ""), c.measure, c.lowest, c.below]),
    },
  ],
  params: () => ({ ":year": YEAR }),
  about: () => "Compares eight claims with four years of records.",
  agree(rows, s) {
    const known = figures(people(s));
    const same = read(people(s), s.exact).every(({ claim, result }, i) => {
      const figure = known.get(claim.measure);
      return rows[i]?.line === claim.line && rows[i].result === result && (figure === undefined ? rows[i].figure === null : Math.abs(+rows[i].figure! - figure) < 1e-9);
    });
    return same && rows.length === claimsFor(0).length ? `All ${rows.length} results agree with the demo.` : "The results do not match the demo.";
  },
};
