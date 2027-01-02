// "Run the real code here": the public repository, unchanged, on Python in the browser.
// Nothing loads until someone asks for it.
import type { Mounted } from "../lib/frame.ts";
import { count, esc } from "../lib/html.ts";
import { play } from "../lib/player.ts";
import browser from "./browser.py?raw";
import type { State } from "./demo.ts";
import { GATE, type RunName } from "./model.ts";
import { SCENES, everyone } from "./run.ts";
import data from "./runs.json" with { type: "json" };
import scenarios from "./scenarios.py?raw";

const PACKAGE = "/home/pyodide/vergence.zip";

const LEDGERS: Record<RunName, string> = {
  asis: "as delivered",
  journal: "with journal J-1010 copied",
  garble: "with one amount garbled",
  both: "with the same sale missing from both",
};

let python: Promise<any> | undefined;

async function load(): Promise<any> {
  const home = new URL(`${import.meta.env.BASE_URL}engines/`, location.href).href;
  const { loadPyodide } = await import(/* @vite-ignore */ `${home}pyodide/pyodide.mjs`);
  const [py, zip] = await Promise.all([
    loadPyodide({ indexURL: `${home}pyodide/`, packageBaseUrl: `${home}vergence/`, packages: ["pydantic", "pyyaml"] }),
    fetch(`${home}vergence/vergence.zip`).then((r) => r.arrayBuffer()),
  ]);
  await py.loadPackage(`${home}vergence/rapidfuzz-4.0.1-py3-none-any.whl`);
  py.FS.writeFile(PACKAGE, new Uint8Array(zip));
  py.FS.writeFile("/home/pyodide/scenarios.py", scenarios);
  await py.runPythonAsync(`import sys; sys.path.insert(0, "/home/pyodide")\n${browser}`);
  return py;
}

export function wire(live: Mounted<State>): void {
  play(document.querySelector<HTMLElement>("[data-demo]")!, live, { beats: SCENES.map((x) => x.beats), waits: (s) => s.scene === 3 && !everyone(s) });
  const root = document.querySelector<HTMLElement>("[data-gate]");
  if (!root) return;
  const part = <T extends HTMLElement = HTMLElement>(name: string): T => root.querySelector<T>(`[data-g="${name}"]`)!;
  const [run, all, one, again] = ["run", "all", "one", "again"].map((name) => part<HTMLButtonElement>(name));
  const say = part("say");
  const printed = part("printed");
  let on: RunName = "asis";

  const which = (): void => {
    part("which").textContent = `It runs on the two ledgers ${LEDGERS[live.get().run]}, the same as the demo above.`;
  };
  document.querySelector("[data-demo]")?.addEventListener("demo:draw", which);
  which();

  /** Show the buttons that make sense next, and hold them still while Python works. */
  const offer = (...next: HTMLButtonElement[]): void => {
    for (const b of [run, all, one, again]) {
      b.hidden = !next.includes(b);
      b.disabled = false;
    }
    part("which").hidden = !next.includes(run);
  };
  const tell = (bold: string, rest = ""): void => {
    say.innerHTML = `<p><b>${esc(bold)}</b> ${esc(rest)}</p>`;
  };
  const print = (command: string, text: string): void => {
    printed.hidden = false;
    printed.textContent += `${printed.textContent ? "\n" : ""}$ python -m src.${command}\n${text}`;
    printed.scrollTop = printed.scrollHeight;
  };
  const call = async (module: string, ...args: string[]): Promise<number> => {
    const py = await python;
    const [code, text] = JSON.parse(py.globals.get("call")(module, ...args));
    print([module, "--client CLIENT_A", ...args.map((a) => (a.includes(" ") ? `"${a}"` : a))].join(" "), text);
    return code;
  };
  const guard = (work: () => Promise<void>) => async (): Promise<void> => {
    for (const b of [run, all, one, again]) b.disabled = true;
    try {
      await work();
    } catch (e) {
      console.warn(e);
      python = undefined;
      tell("Python couldn’t run in this browser.", "What it printed when this page was made is below.");
      root.querySelector("details")!.open = true;
      offer(run);
    }
  };

  const begin = async (): Promise<void> => {
    on = live.get().run;
    printed.textContent = "";
    if (!python) tell("Loading Python into this page.", "It is about 9 MB, so give it a few seconds.");
    const py = await (python ??= load());
    py.globals.get("begin")(PACKAGE, on);
    const code = await call("run");
    if (code !== 2) throw new Error("The first run should have stopped for a person.");
    tell("It stopped, as it should.", `${count(GATE.waiting.length, "column")} need a person before anything is compared.`);
    offer(all, one);
  };

  const finish = (...choice: string[]) => async (): Promise<void> => {
    await call("approve", ...choice);
    const t0 = performance.now();
    await call("run");
    const ms = Math.round(performance.now() - t0);
    const py = await python;
    const found: string[][] = JSON.parse(py.globals.get("register")());
    const [, , model] = JSON.parse(py.globals.get("mapping")());
    const wanted = data.runs[on].found;
    const same = found.length === wanted.length && found.every(([check, value, words], i) => wanted[i].check === check && wanted[i].value === value && wanted[i].says === words);
    if (!same) tell("This run doesn’t match the demo above.", `It found ${count(found.length, "difference")}, and the demo shows ${wanted.length}.`);
    else if (model)
      tell(
        `The same ${found.length} differences, but nobody looked at ${model} of the columns.`,
        "One approval was enough to let the rest through, because each proposal was above the 0.85 mark. That is the first thing I would change.",
      );
    else tell(`The same ${found.length} differences as the demo above.`, `Every check, amount and word matches. The second run took ${ms} ms in this page, and asked no model.`);
    offer(again);
  };

  run.addEventListener("click", guard(begin));
  again.addEventListener("click", guard(begin));
  all.addEventListener("click", guard(finish("--approve-all")));
  one.addEventListener("click", guard(finish("--approve", GATE.waiting[0].from)));
  offer(run);
}
