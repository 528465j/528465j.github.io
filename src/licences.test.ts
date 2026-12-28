import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

test("the licence page names everything the site hands out, at the version it hands out", () => {
  const page = read("../public/licences.txt");
  const lock = JSON.parse(read("../package-lock.json")).packages;
  const python = JSON.parse(read("../node_modules/pyodide/pyodide-lock.json")).info.python;
  assert.ok(page.includes(`Pyodide ${lock["node_modules/pyodide"].version}`));
  assert.ok(page.includes(`sql.js ${lock["node_modules/sql.js"].version}`));
  assert.ok(page.includes(`Python ${python}`));
  const wheels = readdirSync(new URL("../public/engines/vergence/", import.meta.url)).filter((f) => f.endsWith(".whl"));
  assert.equal(wheels.length, 7);
  for (const f of wheels) {
    const [name, version] = f.split("-");
    assert.ok(page.includes(`${name.replaceAll("_", "-")} ${version}`), f);
  }
});
