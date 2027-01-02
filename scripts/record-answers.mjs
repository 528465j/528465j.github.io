// Asks a language model every question that the Azure OpenAI assistant demo can show, once each, and saves what it wrote.
//
//     llama-server -m gpt-oss-20b-MXFP4.gguf -c 4096
//     node scripts/record-answers.mjs http://127.0.0.1:8080
//
// The model is gpt-oss-20b (Apache 2.0), an open model that OpenAI publishes. It runs on one computer, in llama.cpp.
// The site only reads src/demos/rag/answers.json, so no model runs when it is built or read. Each answer is kept under
// the fingerprint of its exact prompt: after a change to the guides, the chunks or the rules, run this again and it asks
// only what is new. It takes about an hour with no graphics card. The real assistant used Azure OpenAI.
import { readFileSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { QUESTIONS } from "../src/demos/rag/model.ts";
import { fingerprint, looks, prompt } from "../src/demos/rag/assistant.ts";

const FILE = new URL("../src/demos/rag/answers.json", import.meta.url);
const [home = "http://127.0.0.1:8080"] = process.argv.slice(2);

/** What is already saved, if anything is. */
function saved() {
  try {
    return JSON.parse(readFileSync(FILE, "utf8"));
  } catch {
    return {};
  }
}

/** Waits as long as it takes: on a small computer an answer can need a minute. */
const post = (body) =>
  new Promise((done, fail) => {
    const call = request(`${home}/completion`, { method: "POST", headers: { "content-type": "application/json" } }, (reply) => {
      let text = "";
      reply.setEncoding("utf8");
      reply.on("data", (part) => (text += part));
      reply.on("end", () => (reply.statusCode === 200 ? done(JSON.parse(text)) : fail(new Error(`The model answered ${reply.statusCode}: ${text}`))));
    });
    call.on("error", fail);
    call.end(JSON.stringify(body));
  });

/** The model's own layout for a conversation. It is given in full, so that it thinks briefly and the chances of each word come back. */
const laid = ({ system, user }) =>
  "<|start|>system<|message|>You are ChatGPT, a large language model trained by OpenAI.\nKnowledge cutoff: 2024-06\nCurrent date: 2026-12-01\n\nReasoning: low\n\n" +
  "# Valid channels: analysis, commentary, final. Channel must be included for every message.<|end|>" +
  `<|start|>developer<|message|># Instructions\n\n${system}<|end|><|start|>user<|message|>${user}<|end|><|start|>assistant`;
const FINAL = "<|channel|>final<|message|>";
/** One kind of apostrophe, hyphen and space. */
const tidy = (text) => text.replaceAll("'", "’").replaceAll("\u2011", "-").replace(/[\u00a0\u202f]/g, " ");

/** The words of the answer, each with the others that the model weighed up, in percent. One that it was sure of stands alone. */
function weighed(tokens) {
  const start = tokens.findLastIndex((t) => t.token === "<|message|>") + 1;
  return tokens.slice(start).filter((t) => t.token && !t.token.startsWith("<|")).map(({ token, top_logprobs }) => {
    const chance = (x) => Math.round(100 * Math.exp(x.logprob));
    const mine = top_logprobs.find((x) => x.token === token);
    const others = top_logprobs.filter((x) => x.token !== token && chance(x) >= 1 && !x.token.startsWith("<|")).slice(0, 3);
    return others.length ? [tidy(token), mine ? chance(mine) : 0, ...others.flatMap((x) => [tidy(x.token), chance(x)])] : tidy(token);
  });
}

/** Layout is left out: bold, headings, line breaks and the marks of a list. */
const flat = (text) => text.replace(/^\s*(?:[-•]|#+)\s+/gm, "").replaceAll("*", "").trim().replace(/\s+/g, " ");
/** This site has no long dashes, so the model is kept from writing one. */
const NO_DASH = ["\u2013", " \u2013", "\u2014", " \u2014", "\u2013\n"].map((text) => [text, false]);
/** Anything that still doesn't fit is asked for again, with a little chance let in: a phone number that it made up, or an
 * American spelling. So is an answer that never came. */
const UNFIT = /[\u2013\u2014*]| - |\b1[38]00\b|\b\w+iz(e|ed|ing|ation)\b(?<!\b(size|sized|resize|prize|seized))|\b(cancel|travel|label)(ed|ing|er)\b|\b(color|favor|center|license)\w*/i;
async function ask(told, shown) {
  let last;
  // Where the chances of each word are shown, the first try is the model left to itself
  const tries = [...(shown ? [{ temperature: 0 }] : []), ...[0, 0.4, 0.4, 0.6].map((temperature) => ({ temperature, logit_bias: NO_DASH }))];
  for (const [i, change] of tries.entries()) {
    const reply = await post({ prompt: laid(told), n_predict: 900, n_probs: 5, cache_prompt: true, stop: ["<|return|>"], seed: i + 1, ...change });
    const [, text] = reply.content.split(FINAL);
    if (!text?.trim()) {
      console.log("    no answer, asking again");
      continue;
    }
    last = { text: shown ? tidy(text).trim().replace(/\s+/g, " ") : flat(tidy(text)), next: weighed(reply.completion_probabilities) };
    if (!UNFIT.test(last.text)) return last;
    console.log(`    asking again after: ${last.text}`);
  }
  if (!last) throw new Error(`No answer to: ${told.user.split("Question: ").at(-1)}`);
  return last;
}

const wanted = new Map();
for (const { s, q, shown } of looks()) {
  const told = prompt(s, q);
  const key = fingerprint(told);
  // The last question has another checked answer once its guide is written, so it goes by the next number
  const of = s.grown && q === QUESTIONS.length - 1 ? q + 1 : q;
  if (!wanted.has(key)) wanted.set(key, { told, of, shown });
}
const before = saved();
const said = {};
const next = {};
for (const [key, { shown }] of wanted)
  if (before.said?.[key] && !UNFIT.test(before.said[key][1]) && (!shown || before.next?.[key])) {
    said[key] = before.said[key];
    if (shown) next[key] = before.next[key];
  }
const todo = [...wanted].filter(([key]) => !said[key]);
console.log(`${wanted.size} different prompts, ${todo.length} to ask`);
for (const [i, [key, { told, of, shown }]] of todo.entries()) {
  const reply = await ask(told, shown);
  said[key] = [of, reply.text];
  if (shown) next[key] = reply.next;
  const ordered = (all) => Object.fromEntries([...wanted.keys()].filter((k) => all[k]).map((k) => [k, all[k]]));
  const lines = (all) => `{\n${Object.entries(ordered(all)).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n }`;
  writeFileSync(FILE, `{\n "model": "gpt-oss-20b",\n "slip": ${before.slip ?? 0},\n "said": ${lines(said)},\n "next": ${lines(next)}\n}\n`);
  console.log(`${i + 1}/${todo.length} ${told.user.split("Question: ").at(-1)}\n    ${reply.text}`);
}
