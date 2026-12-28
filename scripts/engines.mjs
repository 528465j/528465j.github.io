// Copies Pyodide, the Python that runs in a browser, from node_modules into the site.
// It is 13 MB and comes from npm, so it stays out of git. The Vergence page loads it on request.
import { copyFile, mkdir, stat } from "node:fs/promises";

const from = new URL("../node_modules/pyodide/", import.meta.url);
const to = new URL("../public/engines/pyodide/", import.meta.url);
await mkdir(to, { recursive: true });
for (const file of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) {
  const [a, b] = await Promise.all([stat(new URL(file, from)), stat(new URL(file, to)).catch(() => null)]);
  if (a.size !== b?.size) await copyFile(new URL(file, from), new URL(file, to));
}
