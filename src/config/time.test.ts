import assert from "node:assert/strict";
import { test } from "node:test";
import profile from "../data/profile.json" with { type: "json" };
import { lasted } from "./time.ts";

test("a role’s length counts its first and its last month", () => {
  assert.equal(lasted("Jan 2024 to Jan 2024"), "1 month");
  assert.equal(lasted("Jan 2024 to Dec 2024"), "1 year");
  assert.equal(lasted("Dec 2023 to Jan 2026"), "2 years 2 months");
  assert.equal(lasted("Aug 2026 to present"), "");
});

test("the lengths on the home page are these", () => {
  assert.deepEqual(
    profile.experience.map((job) => [job.title, lasted(job.dates)]),
    [
      ["Analyst, Data and Operations", ""],
      ["Senior Consultant", "5 months"],
      ["Consultant", "1 year 7 months"],
      ["Data Analysis and Research Assistant", "6 months"],
      ["Data Analyst", "1 year 2 months"],
      ["Associate Data Analyst", "1 year 11 months"],
    ],
  );
});
