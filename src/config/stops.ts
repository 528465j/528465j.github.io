/** One stop in a page's navigator: a section of that same page, and what a reader finds there. */
export interface Stop {
  /** The id of the section. */
  id: string;
  name: string;
  note?: string;
  /** Something to press or change waits there. */
  live?: boolean;
  /** Places inside the section. */
  parts?: { id: string; name: string; /** How many there are inside. */ count?: number }[];
}

/** Where every page ends. */
export const CONTACT: Stop = { id: "contact", name: "Contact", note: "Email, LinkedIn and work rights" };

const list = new Intl.ListFormat("en-AU");

/** The sections that milestone pages share, by id. A page takes the ones it has, in its own order. */
export const shared = {
  part: { id: "my-part", name: "My part", note: "What I did myself" },
  results: { id: "results", name: "Results", note: "What came of it" },
  questions: (n: number): Stop => ({ id: "questions", name: "Questions worth asking me", note: `${n} of them, with my answers` }),
  code: (languages: string[]): Stop => ({ id: "code", name: "The rule, in code", note: `In ${list.format(languages)}`, live: languages.includes("SQL") }),
  checks: (name: string): Stop => ({ id: "checks", name, note: "Plant a bug, and see them catch it", live: true }),
  real: { id: "real", name: "What is real here", note: "And what is made up" },
  more: { id: "more", name: "More milestones", note: "Three to look at next" },
} as const;
