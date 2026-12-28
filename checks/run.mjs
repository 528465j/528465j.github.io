// Every check that needs more than Node on its own. Build the site first.
//   npm run check             all of them
//   npm run check -- site     one of them: rules, site or vergence
// Python needs pandas and the packages in Vergence's requirements.txt. Set PYTHON to choose which Python.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const python = process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3");
const { commit } = JSON.parse(readFileSync(here("../src/demos/vergence/runs.json"), "utf8"));

const run = (command, args) =>
  new Promise((done) => {
    const job = spawn(command, args, { env: process.env });
    let out = "";
    for (const stream of [job.stdout, job.stderr]) stream.on("data", (d) => (out += d));
    job.on("error", (e) => done({ out: `FAIL ${command} did not start: ${e.message}\n`, code: 1 }));
    job.on("close", (code) => done({ out, code }));
  });

const CHECKS = {
  rules: () => run(process.execPath, [here("rules.mjs")]),
  site: () => run(process.execPath, [here("site.mjs")]),
  /** Compares the page with the public repository, at the commit the page names. */
  async vergence() {
    const folder = process.env.VERGENCE ?? (await mkdtemp(join(tmpdir(), "vergence-")));
    try {
      if (!existsSync(join(folder, ".git"))) {
        const git = (...args) => execFileSync("git", ["-C", folder, ...args], { stdio: "pipe" });
        git("init", "-q");
        git("fetch", "-q", "--depth", "1", "https://github.com/528465j/vergence.git", commit);
        git("checkout", "-q", "FETCH_HEAD");
      }
      const { out, code } = await run(python, [here("vergence.py"), folder]);
      return { code, out: code ? `FAIL Vergence, the page against the public code: ${out.trim().split("\n").at(-1)}\n` : `ok   Vergence, the page against the public code: ${out.trim().split("\n").at(-1)}\n` };
    } catch (e) {
      return { code: 1, out: `FAIL Vergence, the page against the public code: ${String(e.stderr ?? e.message).trim().split("\n").at(-1)}\n` };
    } finally {
      if (!process.env.VERGENCE) await rm(folder, { recursive: true, force: true });
    }
  },
};

const wanted = process.argv.slice(2);
const names = wanted.length ? wanted : Object.keys(CHECKS);
const results = await Promise.all(names.map((n) => CHECKS[n]?.() ?? { code: 1, out: `FAIL There is no check called ${n}\n` }));
for (const { out } of results) process.stdout.write(out);
process.exit(results.some((r) => r.code) ? 1 : 0);
